# Why Database Sharding and Table Partitioning?

## Interview Question

Why do we need database sharding and table partitioning (i.e., how should the database layer be designed when building high-concurrency systems)? Which sharding middleware have you used? What are the pros and cons of different sharding middleware solutions? How specifically have you implemented vertical or horizontal partitioning in your database?

## Interviewer's Mindset

This topic inevitably touches on **high concurrency**, because database sharding and table partitioning are fundamentally aimed at solving two core challenges: **supporting high concurrency** and **handling massive data volumes**. To be honest, in internet company interviews today, this topic is almost guaranteed to come up. Database sharding is such a ubiquitous technical topic that interviewers feel compelled to ask it, and it would be unacceptable for a candidate to be unfamiliar with it.

## Deep Dive into the Question

### Why Database Sharding and Table Partitioning? (How to design the database layer for high-concurrency systems?)

Simply put, database sharding (splitting databases) and table partitioning (splitting tables) are two distinct concepts, so don't confuse them. A system might shard databases without partitioning tables, or partition tables within a single database, or do both.

Let me walk you through a scenario first.

Suppose we are currently a small startup (or a newly launched department at a tech giant). We have 200,000 registered users, 10,000 daily active users (DAU), 1,000 new records per day per table, and a peak concurrent request rate of just 10 QPS. Goodness, for a system like this, an engineer with a few years of experience working with a few junior devs can handle it with minimal effort.

Unexpectedly, our luck strikes—the CEO leads us on a path of explosive business growth. A few months later, registered users reach 20 million! DAU hits 1 million! Single-table data increases by 100,000 rows per day! Peak concurrency hits 1,000 QPS! Meanwhile, the company closes two funding rounds, pulling in hundreds of millions of RMB, with a valuation reaching hundreds of millions of USD. We are becoming a mini-unicorn!

Alright, people are starting to feel the pressure now. Why? Because adding 100,000 rows a day means 3 million rows a month. Our single tables already have several million records and will soon break 10 million. It's still barely manageable. The peak request load is 1,000 QPS; with a few application instances deployed behind a load balancer, a single database can still tolerate 1,000 QPS. But everyone is starting to get anxious—what happens next?

Over the next few months, holy cow, the CEO keeps delivering magic. Registered users hit 100 million, and the company raises billions of RMB, reaching a multi-billion-dollar valuation to become the hottest star startup of the year! We are so lucky.

But we are also unfortunate, because DAU has now topped tens of millions, single tables add 500,000 new records daily, and total row count per table has reached 20 to 30 million! The system can no longer handle it! Disk storage is rapidly getting depleted! Peak concurrency surges to an astonishing `5000~8000` QPS! Seriously, I guarantee your system would have crashed long before reaching this point!

So, seeing this, you probably get what database sharding and table partitioning are all about. It inherently evolves alongside your business growth. As business expands, user count, data volume, and request rates skyrocket—and a single database instance will inevitably fail to cope.

#### Table Partitioning

For instance, if a single table holds tens of millions of rows, can it hold up? Absolutely not. **Excessive data volume in a single table** drastically degrades SQL **execution performance**, causing queries to run extremely slowly. In my experience, once a single table reaches several million rows, performance noticeably degrades, meaning it's time to partition the table.

What does table partitioning mean? It means splitting the data of one logical table across multiple physical tables, so you query a specific table during execution. For example, partitioning by user ID places a specific user's data into a specific table. Any operation for that user only targets that table. This keeps the data volume of each table within a manageable threshold, such as under 2 million rows per table.

#### Database Sharding

What does database sharding mean? In practice, a single database instance typically caps out at around 2,000 QPS before needing scaling, and for ideal health, single-instance concurrency should be kept around 1,000 QPS. Therefore, you split the data of one single database across multiple physical database instances, directing traffic to the appropriate instance upon access.

This is what we call **database sharding and table partitioning**. Now, do you understand why we need it?

| # | Before Sharding/Partitioning | After Sharding/Partitioning |
| --- | --- | --- |
| Concurrency Support | Single MySQL instance; cannot handle high concurrency | Multiple MySQL instances; concurrent handling capacity increases exponentially |
| Disk Usage | Disk capacity on single MySQL instance nearly maxed out | Split across multiple DBs; significantly reduces disk usage per database server |
| SQL Execution Performance | Single table data volume is too large; SQL runs slower and slower | Single table data volume drops; SQL execution efficiency improves significantly |

### Which Sharding Middleware Have You Used? What are Their Pros and Cons?

This question tests your knowledge of popular sharding middleware solutions, their respective pros and cons, and your practical experience with them.

Common ones include:

- Cobar
- TDDL
- Atlas
- Sharding-jdbc
- Mycat

#### Cobar

Developed and open-sourced by Alibaba's B2B team, Cobar is a **proxy-based solution** sitting between application servers and database servers. Applications access the Cobar cluster via JDBC drivers, and Cobar decomposes and distributes SQL statements across different MySQL database instances according to sharding rules. It was usable in earlier years, but hasn't been updated in recent years and is essentially deprecated with almost no current usage. Furthermore, it lacks support for read/write splitting, stored procedures, cross-database JOINs, and pagination operations.

#### TDDL

Developed by the Taobao team, this is a **client-side library solution**. It supports basic CRUD syntax and read/write splitting, but lacks support for JOINs and multi-table queries. It is rarely used today because it tightly couples with Taobao's Diamond configuration management system.

#### Atlas

Open-sourced by 360, this is a **proxy-based solution**. It was adopted by several companies in the past, but its major downside is that community maintenance ceased over 5 years ago. As a result, very few companies use it today.

#### Sharding-jdbc

Open-sourced by Dangdang, this is a client-side solution under the [`ShardingSphere`](https://shardingsphere.apache.org) ecosystem (which also offers a proxy-layer solution called Sharding-Proxy). It has seen widespread adoption due to rich SQL syntax support and few operational restrictions. As of April 2019, it reached version `4.0.0-RC1`, supporting sharding/partitioning, read/write splitting, distributed ID generation, and flexible transactions (maximum effort delivery, TCC transactions). It enjoys broad production adoption (as documented on its official site since 2017) and maintains an active community with ongoing development, making it a **solid choice today**.

#### Mycat

Evolved from Cobar, Mycat is a **proxy-based solution** with comprehensive features. It is a very popular and increasingly prevalent database middleware with an active community and growing production adoption. However, compared to Sharding-JDBC, it is relatively younger and less battle-tested.

#### Summary

In conclusion, the top two candidates to consider today are Sharding-JDBC and Mycat.

The **advantages of client-side solutions like Sharding-JDBC are no separate deployment needed, low ops overhead, and high performance without proxy forwarding latency**. However, upgrading requires updating dependencies and redeploying every application service, **coupling** every project directly with the Sharding-JDBC dependency.

The **disadvantage of proxy-based solutions like Mycat is the deployment and maintenance overhead** of running dedicated middleware instances. The **key benefit, however, is transparency to applications**—upgrades and configurations are handled centrally at the middleware layer without affecting application code.

In practice, both approaches are viable. My recommendation for small-to-medium-sized companies is Sharding-JDBC: client-side libraries are lightweight, low-maintenance, require no extra ops headcount, and fit simpler system architectures with fewer projects. For medium-to-large enterprises, a proxy-based solution like Mycat is often preferable: with numerous systems, large teams, and dedicated platform engineers, a dedicated team can maintain Mycat while all application services consume it transparently.

### How Do You Specifically Implement Vertical or Horizontal Partitioning in Your Database?

**Horizontal Partitioning (Horizontal Sharding)** means distributing the data of a logical table across multiple tables residing in multiple database instances. Every database table shares the exact same schema, but holds distinct subsets of data; the union of all tables constitutes the full dataset. The purpose of horizontal partitioning is to distribute data evenly across multiple databases to handle higher concurrency and scale storage capacity.

![database-split-horizon](./images/database-split-horizon.png)

**Vertical Partitioning (Vertical Splitting)** means **splitting a table with many columns into multiple tables across one or more databases**. Each resulting table has a different schema containing a subset of the original columns. Typically, **frequently accessed high-frequency fields are grouped into one primary table**, while **less frequently accessed low-frequency fields are placed into another table**. Because databases utilize buffer caches, smaller row sizes in high-frequency tables allow more rows to fit into cache memory, thereby boosting performance. This pattern is most commonly applied at the table level.

![database-split-vertically](./images/database-split-vertically.png)

This is quite common. Many developers have implemented it themselves: breaking down a massive entity table into distinct tables, such as an order core table, an order payment table, and an order item table.

There is also **table-level partitioning** (sharding a table into N physical tables) to **keep the row count per table within a controlled threshold**, ensuring optimal SQL performance. Larger table sizes invariably degrade SQL query performance. A typical rule of thumb is keeping single-table rows around 2 million, though depending on query patterns, thresholds might range from 1 to 5 million. The more complex your SQL queries are, the smaller your target table size should be.

Whether you perform database sharding or table partitioning, the middleware solutions mentioned earlier fully support both. Essentially, **the middleware automatically routes queries to the target database and physical table based on a specified sharding key** (e.g., `user_id`).

When designing sharding for your own projects, consider this approach: **Vertical partitioning** can be done at the table layer by splitting wide tables with numerous columns. **Horizontal sharding** is applied when single-instance concurrency or storage reaches capacity limits; you choose an appropriate sharding key to distribute the load. **Table partitioning** is used when, despite spreading data across databases, individual physical tables remain too large—you partition them to ensure manageable row counts per table.

Furthermore, there are two primary **strategies for sharding data**:

- **Range-Based Partitioning**: Data is split into continuous ranges across databases/tables, typically based on **time ranges** (e.g., monthly). However, this strategy is less commonly used because it easily creates hot spot issues, where the majority of traffic hits only the node storing the most recent data.
- **Hash-Based Partitioning**: Data is uniformly distributed by applying a hash function to a specific field (sharding key). This is the most common approach.

The advantage of **range-based partitioning** is effortless capacity expansion: you simply provision a new database node for each upcoming month, and writes naturally flow into the new node. The downside is uneven load distribution, as most read/write traffic focuses on recent data. Its production usage depends heavily on the specific domain.

The advantage of **hash-based partitioning** is even distribution of data volume and request traffic across nodes. The downside is complex scaling/resharding: expanding nodes requires data migration, where existing data must be re-hashed and re-distributed across new databases or tables.