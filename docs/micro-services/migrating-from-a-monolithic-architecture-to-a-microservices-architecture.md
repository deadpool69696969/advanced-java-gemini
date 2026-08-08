# Migrating Monoliths to Microservices Architecture

Migrating a monolithic application to a microservices architecture represents a modernization journey similar to what generations of software engineers have undertaken. In fact, many classic architectural principles can be reused when planning a migration.

One fundamental strategy is **avoiding a Big Bang rewrite**. (A complete rewrite should only be considered when building a brand-new application from scratch). While a complete rewrite sounds tempting, it is fraught with extreme risk and frequently ends in failure, as Martin Fowler famously noted:

> "The only thing a Big Bang rewrite guarantees is a Big Bang!"

Instead, adopt an incremental migration strategy. Gradually build new microservice applications that integrate alongside the legacy monolithic application. Over time, the portion of functionality residing in the monolith shrinks until it either disappears entirely or shrinks down to become just another microservice. This strategy is akin to servicing a car while driving 70 mph down the highway—challenging, but far less risky than a complete rewrite.

Martin Fowler refers to this modernization pattern as the **Strangler Application** (or Strangler Fig pattern), named after strangler fig trees in rainforests. A strangler fig grows around a host tree to reach the canopy; over time, the host tree dies, leaving a self-supporting fig tree structure in its shape. The Strangler pattern follows the same model: build new microservices around a legacy monolith until the legacy application is gradually retired.

Let's explore key strategies for executing this migration.

## Strategy 1: Stop Digging

The **Law of Holes** states: *"If you find yourself in a hole, stop digging."* This is excellent advice when dealing with an unmanageable monolith. In other words, stop growing the monolith. When implementing new features, avoid adding new code to the legacy monolithic codebase. The best approach is developing new features as standalone microservices.

![1](./images/Law-of-Holes.png)


In addition to the new service and the legacy application, there are two key components: first, a request router that handles incoming HTTP requests, acting similarly to an API Gateway. The router sends requests for new features to the newly created microservice, while routing legacy requests to the monolith.

The second component is glue code, which integrates the microservice with the monolith. Microservices rarely exist in isolation and frequently need data owned by the monolith. Glue code resides within the monolith, the microservice, or both, and handles data integration. Microservices read and write data from/to the monolith via glue code.

There are three ways for a microservice to access monolithic data:

- Invoke remote APIs exposed by the monolith
- Access the monolithic database directly
- Maintain a synchronized copy of the data within the microservice

Glue code is also referred to as an Anti-Corruption Layer (ACL) because it protects the clean domain model of the new microservice from being polluted by legacy monolithic domain models. The ACL translates concepts between both models. The term *Anti-Corruption Layer* originated in Eric Evans' classic book *Domain-Driven Design*. Building an anti-corruption layer requires effort, but it is an essential safeguard against sinking back into a monolithic big ball of mud.

Implementing new features as lightweight microservices offers many benefits: it stops the monolith from growing more unmanageable, while microservices themselves can be developed, deployed, and scaled independently.

However, this approach does not resolve existing problems within the monolith itself. To tackle legacy monolith complexity, you must make changes directly inside the monolith. Let's examine strategies for doing so.

## Strategy 2: Separate Frontend and Backend

A key strategy for reducing monolithic complexity is separating the presentation layer from the business logic and data access layers. A typical enterprise application consists of at least three distinct elements:

1. **Presentation Layer**: Handles HTTP requests, responding either to REST API calls or rendering HTML UIs. For complex web applications, the presentation layer accounts for a substantial portion of the codebase.
2. **Business Logic Layer**: The core of the application enforcing business rules.
3. **Data Access Layer**: Accesses infrastructure components such as databases and message brokers.

There is often a clean boundary between the presentation layer and the business/data access logic. The business layer exposes coarse-grained APIs encapsulating core domain functionality. This API forms a natural boundary to split the monolithic application into two smaller applications: a presentation application and a backend logic/data application. After splitting, the presentation layer invokes backend APIs remotely.

![2](./images/Before-and-after-migration.png)

Splitting a monolith this way brings two major advantages: first, both applications can be developed, deployed, and scaled independently (allowing frontend teams to iterate rapidly and run A/B tests); second, it exposes remote APIs that future microservices can invoke.

However, this strategy is only a partial solution. It is likely that one or both halves of the split application remain large and unmanageable, requiring the third strategy to decompose the remaining monolith.


## Strategy 3: Extract Services

The third migration strategy is extracting specific modules from the monolithic application into independent microservices. Each time a module is extracted into a microservice, the monolith becomes simpler. Once enough modules have been converted, the monolith itself ceases to be a problem—it either disappears completely or becomes simple enough to operate as just another service.

### Prioritizing Modules for Extraction

A large and complex monolithic application consists of dozens or hundreds of modules, each of which is a candidate for extraction. Deciding which module to extract first is often a challenge. It is generally best to start with modules that are easiest to extract. This allows developers to gain experience that will prove invaluable for subsequent modularization work.

Converting a module into a microservice usually takes time. Modules can be prioritized based on the value gained from extraction. Starting with frequently changing modules often yields the highest benefit. Once a module is converted into a microservice, it can be developed and deployed independently, accelerating development cycles.

Extracting resource-heavy modules first is another good prioritization criterion. For example, extracting an in-memory cache/database into a microservice allows it to be deployed on high-memory hosts. Similarly, extracting compute-intensive algorithmic modules allows deployment on high-CPU hosts. Converting resource-heavy modules into microservices makes scaling easier.

Identifying existing coarse-grained boundaries to decide which module to extract is also helpful, making migration simpler and easier. For instance, a module that only communicates asynchronously with other applications forms a clear boundary that can easily be extracted into a microservice.

### How to Extract a Module

The first step in extracting a module is defining a clear, coarse-grained API interface between the module and the monolith. Because the monolith needs data from the microservice and vice versa, this often resembles a bidirectional API. Balancing dependency management and granular interface contracts can be challenging, especially for business logic layers using domain model patterns, often requiring code changes to resolve tight coupling.

Once the coarse-grained interface is defined, the module is converted into a standalone microservice. To achieve this, inter-process communication (IPC) glue code is implemented to exchange messages between the monolith and the microservice.

![3](./images/30103116_ZCcM.png)

In this example, module Z (which uses module Y) is selected for extraction, while its elements are used by module X. The first migration step is defining a set of coarse-grained APIs: the first interface is an internal API used by module X to invoke module Z; the second is an external interface used by module Z to invoke module Y.

The second step is converting the module into a standalone service. Both internal and external interfaces switch to IPC-based communication. Module Z is integrated into a microservice framework to handle operational requirements such as service discovery.

Once extracted, the new service can be developed, deployed, and scaled independently from the monolith and other services. You can also rewrite the service from scratch; in that case, the API integration code between the service and the monolith acts as an anti-corruption layer, translating between two domain models. Each extracted service brings you one step closer to a full microservices architecture. Over time, the monolith shrinks, while independent microservices grow.

Migrating an existing application to a modern microservices architecture should not be done via a massive full rewrite. Instead, adopt an incremental migration strategy. Three key strategies can be considered: implementing new features as microservices; separating the presentation layer from business logic and data access layers; and extracting existing modules into standalone microservices. Over time, as microservices expand, team agility and development efficiency will increase significantly.

