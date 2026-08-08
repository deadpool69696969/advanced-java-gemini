# High Concurrency Architecture

## [Message Queues](./mq-interview.md)

-   [Why use message queues? What are their advantages and disadvantages? Compare Kafka, ActiveMQ, RabbitMQ, and RocketMQ.](./why-mq.md)
-   [How to ensure high availability for message queues?](./how-to-ensure-high-availability-of-message-queues.md)
-   [How to prevent duplicate message consumption (ensure consumer idempotency)?](./how-to-ensure-that-messages-are-not-repeatedly-consumed.md)
-   [How to guarantee reliable message delivery and prevent message loss?](./how-to-ensure-the-reliable-transmission-of-messages.md)
-   [How to guarantee strict message ordering?](./how-to-ensure-the-order-of-messages.md)
-   [How to resolve message delay, queue expiration, and backlog accumulation?](./mq-time-delay-and-expired-failure.md)
-   [How to design a custom high-performance message queue framework?](./mq-design.md)

## [Search Engines](./es-introduction.md)

-   [How does Elasticsearch achieve distributed architecture?](./es-architecture.md)
-   [What are the underlying mechanics of writing, querying, and searching in Elasticsearch? How does inverted index work?](./es-write-query-search.md)
-   [How to optimize query performance in Elasticsearch at scale (billions of records)?](./es-optimizing-query-performance.md)
-   [What is a production-grade Elasticsearch cluster deployment architecture?](./es-production-cluster.md)

## Caching

-   [How to use caching effectively in projects and avoid common pitfalls?](./why-cache.md)
-   [What are the differences between Redis and Memcached? Explain Redis single-threaded architecture.](./redis-single-thread-model.md)
-   [What data types does Redis support and when should each be used?](./redis-data-types.md)
-   [What are Redis expiration policies and LRU cache eviction algorithms?](./redis-expiration-policies-and-lru.md)
-   [How to achieve high concurrency and high availability with Redis master-slave replication and Sentinel?](./how-to-ensure-high-concurrency-and-high-availability-of-redis.md)
-   [What persistence mechanisms does Redis support (RDB vs. AOF)?](./redis-persistence.md)
-   [How does Redis Cluster work? How does cluster sharding and hash slot routing work?](./redis-cluster.md)
-   [How to prevent cache avalanche, cache penetration, and cache breakdown?](./redis-caching-avalanche-and-caching-penetration.md)
-   [How to maintain consistency between cache and database (double-write consistency)?](./redis-consistence.md)
-   [How to resolve Redis concurrent key competition and CAS transactions?](./redis-cas.md)
-   [How to deploy Redis in a production environment?](./redis-production-environment.md)
-   [How does the Redis rehash process work?](./redis-rehash.md)

## Database Sharding

-   [Why perform database sharding and how to choose sharding middleware?](./database-shard.md)
-   [How to migrate from a non-sharded database to a sharded database dynamically?](./database-shard-method.md)
-   [How to design a database sharding scheme supporting dynamic expansion and contraction?](./database-shard-dynamic-expand.md)
-   [How to generate globally unique IDs in a sharded database?](./database-shard-global-id-generate.md)

## Read-Write Separation

-   [How to implement MySQL read-write separation and resolve master-slave replication lag?](./mysql-read-write-separation.md)

## High Concurrency System Design

-   [How to design a high-concurrency system from scratch?](./high-concurrency-design.md)
