# Event-Driven Data Management for Microservices

## 1.1 Microservices and Distributed Data Management Issues

Monolithic applications typically rely on a single relational database. This provides the benefit of ACID transactions, which offer several critical operational characteristics:

1. **Atomicity** – All changes are atomic.
2. **Consistency** – The database state remains consistent.
3. **Isolation** – Transactions appear to execute serially, even when concurrent.
4. **Durability** – Once a transaction is committed, it cannot be rolled back.

Given these properties, an application can be simplified to: start a transaction, perform multiple changes (inserts, deletes, updates), and commit the transaction.

Another advantage of using a relational database is the support for SQL (a powerful, declarative, table-transformation query language). Users can easily combine data from multiple tables via queries, with the RDBMS query optimizer determining the best execution plan, sparing the user from worrying about low-level concerns like data access paths. Furthermore, because all application data resides in a single database, querying is straightforward.

However, in a microservices architecture, data access becomes highly complex because data is private to each microservice, and the only way to access it is through APIs. This encapsulated data access ensures loose coupling and independence between microservices. If multiple services need to access the same data, the schema must be updated, and coordination is required across all services.

Moreover, different microservices often use different databases. Applications generate various types of data, and a relational database is not always the optimal choice. In some scenarios, a NoSQL database may provide a more convenient data model, offering better performance and scalability. For example, an application that generates and searches strings might use a text search engine like Elasticsearch. Similarly, an application generating social graph data might use a graph database like Neo4j. Consequently, microservice-based applications typically use a combination of SQL and NoSQL databases, an approach known as **polyglot persistence**.

A partitioned, polyglot-persistent architecture for data storage has many advantages, including loosely coupled services and improved performance and scalability. However, it also introduces challenges in distributed data management.

The first challenge is how to complete a transaction while maintaining data consistency across multiple services. To illustrate this, consider an online B2B store. The Customer Service maintains various information, such as credit lines. The Order Service manages orders and needs to verify that a new order does not conflict with a customer's credit limit. In a monolithic application, the Order Service would simply use an ACID transaction to check available credit and create the order.

Conversely, in a microservices architecture, the Order and Customer tables are private to their respective services, as shown in the figure below:

![service table](./images/Private-table-of-the-corresponding-service.png)

The Order Service cannot directly access the Customer table; it can only access it through the API published by the Customer Service. The Order Service could use distributed transactions, also known as two-phase commit (2PC). However, 2PC is not a viable option for modern applications. According to the CAP theorem, one must choose between availability and ACID consistency, and availability is generally the better choice. Furthermore, many modern technologies, such as many NoSQL databases, do not support 2PC. Maintaining data consistency between services and databases is a fundamental requirement, so we must find alternative solutions.

The second challenge is how to search for data across multiple services. For example, imagine an application needs to display a customer and their orders. If the Order Service provides an API to accept user order information, the user might use an application-level join to retrieve the data. The application receives user information from the Customer Service and orders from the Order Service. Assuming the Order Service only supports querying orders by a private key (perhaps because it uses a NoSQL database that only supports primary key lookups), there is no straightforward way to retrieve the required data.

## 1.2 Event-Driven Architecture

For many applications, the solution is to use an **event-driven architecture**. In this architecture, when an important event occurs, a microservice publishes an event, such as an update to a business entity. When microservices that subscribe to these events receive them, they can update their own business entities, which may trigger the publication of further events.

Events can be used to implement business transactions that span multiple services. A transaction typically consists of a series of steps, where each step is performed by a microservice that updates a business entity and publishes an event to trigger the next step. The figure below shows how to use an event-driven approach to check credit availability when creating an order, with microservices exchanging events via a Message Broker.

1. The Order Service creates an Order with a NEW status and publishes an "Order Created Event."

![Order-Created-Event](./images/Order-Created-Event.png)

2. The Customer Service consumes the Order Created Event, reserves credit for the order, and publishes a "Credit Reserved Event."

![Credit-Reserved-Event](./images/Credit-Reserved-Event.png)

3. The Order Service consumes the Credit Reserved Event and changes the order status to OPEN.

![Status-is-OPEN](./images/Status-is-OPEN.png)

More complex scenarios can introduce additional steps, such as reserving inventory while checking user credit.

Given that (a) each service atomically updates its database and publishes an event, and (b) the message broker ensures at least-once event delivery, business transactions can be completed across multiple services (though these are not ACID transactions). This pattern provides weak determinism, such as **eventual consistency**. This type of transaction is referred to as the **BASE model**.

Events can also be used to maintain pre-joined views of data owned by different microservices. A service that maintains such a view subscribes to relevant events and updates the view. For example, a Customer Order View Update Service (which maintains the customer order view) would subscribe to events published by both the Customer Service and the Order Service.

![pre-join](./images/pre-join.png)

When the Customer Order View Update Service receives a customer or order event, it updates the customer order view dataset. A document database (such as MongoDB) can be used to implement the customer order view, storing one document per user. The Customer Order View Query Service is responsible for responding to queries regarding customers and their recent orders (by querying the customer order view dataset).

Event-driven architecture has both advantages and disadvantages. It allows transactions to span multiple services and provides eventual consistency, and it enables applications to maintain materialized views. The downside is that the programming model is more complex than the ACID transaction model: to recover from application-level failures, compensatory transactions must be implemented (e.g., if the credit check fails, the order must be cancelled). Additionally, the application must handle inconsistent data because changes from in-flight transactions are visible, and applications may encounter data inconsistencies when reading un-updated materialized views. Another drawback is that subscribers must detect and ignore redundant events.

## 1.3 Achieving Atomicity

Event-driven architecture also faces the problem of atomicity between database updates and event publication. For example, the Order Service must insert a row into the ORDER table and then publish an Order Created event; these two operations must be atomic. If the service crashes after updating the database but before the event is published, the system enters an inconsistent state. The standard way to ensure atomic operations is to use a distributed transaction involving both the database and the message broker. However, based on the CAP theorem mentioned above, this is not what we want.

### 1.3.1 Publishing Events Using Local Transactions

One way to achieve atomicity is to use a multi-step process involving only local transactions. The trick is to use an EVENT table, which acts as a message queue within the database that stores the business entities. The application initiates a (local) database transaction, updates the business entity state, inserts an event into the EVENT table, and commits the transaction. A separate application process or thread then queries this EVENT table, publishes the event to the message broker, and uses a local transaction to mark the event as published, as shown in the figure below:

![multi-step process](./images/multi-step-process.png)

The Order Service inserts a row into the ORDER table and then inserts an Order Created event into the EVENT table. An event-publishing thread or process queries the EVENT table, requests unpublished events, publishes them, and then updates the EVENT table to mark the events as published.

This method has both pros and cons. The advantage is that it ensures event publication does not depend on 2PC, and the application publishes business-level events without needing to infer what happened. The disadvantage is that developers must remember to publish events, which can lead to errors. Additionally, this method is challenging for applications using NoSQL databases, as NoSQL databases often have limited transaction and query capabilities.

Since this method uses local transactions to update state and publish events without requiring 2PC, let's look at another method for achieving atomicity while updating state.

### 1.3.2 Mining Database Transaction Logs

Another way to achieve atomicity in event publication without 2PC is by mining the database transaction or commit logs. The application updates the database, which generates changes in the database transaction log. A transaction log mining process or thread reads these logs and publishes the changes to the message broker, as shown in the figure below:

![No-2PC-required](./images/No-2PC-required.png)

Examples of this approach include the LinkedIn Databus project, which mines Oracle transaction logs to publish events based on changes. LinkedIn uses Databus to ensure consistency between records within the system.

Another example is the streams mechanism in AWS DynamoDB, a managed NoSQL database. A DynamoDB stream is a time-ordered sequence of changes (create, update, and delete operations) made to a database table over the past 24 hours. Applications can read these changes from the stream and publish them as events.

Transaction log mining also has pros and cons. The advantage is that it ensures every update publishes an event without relying on 2PC. Transaction log mining can simplify the process by decoupling event publication from application business logic. The main disadvantage is that transaction log formats vary by database and even by database version. Furthermore, it is difficult to translate low-level transaction log updates into high-level business events.

The transaction log mining method allows applications to update the database directly without 2PC. Next, we will look at a completely different approach: one that does not rely on updates but depends entirely on events.

### 1.3.3 Using Event Sourcing

**Event sourcing** achieves atomicity without 2PC by using a fundamentally different, event-centric approach to ensure business entity consistency. Instead of storing the current state of an entity, the application saves a series of state-change events for the business entity. The application can reconstruct the current state of the entity by replaying these events. Whenever a business entity changes, a new event is added to the event store. Since saving an event is a single operation, it is inherently atomic.

To understand how event sourcing works, consider an order entity as an example. In a traditional approach, each order is mapped to a row in an ORDER table, and line items are mapped to an ORDER_LINE_ITEM table. In the event sourcing approach, the Order Service stores an order as a sequence of state-change events: Created, Approved, Shipped, Cancelled. Each event includes sufficient data to reconstruct the order state.

![Event-sourcing](./images/Event-sourcing.png)

Events are persisted in an event store, which provides APIs to add and retrieve entity events. The event store is similar to the message broker described earlier, providing an API to subscribe to events. The event store delivers events to all interested subscribers; it is the backbone of an event-driven microservices architecture.

Event sourcing has many advantages: it solves the key problems of event-driven architecture, ensuring that events are reliably published whenever a state change occurs, thereby resolving data consistency issues in microservices. Additionally, because it persists events rather than objects, it avoids the object-relational impedance mismatch problem.

Event sourcing provides a 100% reliable audit log of business entity changes, making it possible to retrieve the state of an entity at any point in time. Furthermore, event sourcing allows business logic to be composed of loosely coupled business entities that exchange events. These advantages make migrating monolithic applications to a microservices architecture relatively easier.

Event sourcing also has several disadvantages. Because it adopts a different or less familiar programming model, the learning curve can be steep. The event store only supports primary key lookups for business entities, so Command Query Responsibility Segregation (CQRS) must be used to handle queries. Consequently, the application must handle eventually consistent data.

## 1.4 Summary

In a microservices architecture, each microservice has its own private dataset. Different microservices may use different SQL or NoSQL databases. Although this database architecture has significant advantages, it also faces challenges in distributed data management. The first challenge is how to maintain business transaction consistency across multiple services; the second is how to retrieve consistent data in a multi-service environment.

The best solution is to adopt an event-driven architecture. One of the challenges encountered is how to atomically update state and publish events. Several methods can solve this, including treating the database as a message queue, transaction log mining, and event sourcing.