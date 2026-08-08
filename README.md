# Advanced Java Engineer & Architecture Guide

[![stars](https://img.shields.io/github/stars/doocs/advanced-java?color=42b883&logo=github&style=flat-square&logoColor=ffffff)](https://github.com/doocs/advanced-java/stargazers)
[![forks](https://img.shields.io/github/forks/doocs/advanced-java?color=42b883&logo=github&style=flat-square&logoColor=ffffff)](https://github.com/doocs/advanced-java/network/members)
[![license](https://img.shields.io/github/license/doocs/advanced-java?color=42b883&style=flat-square&logo=homeassistantcommunitystore&logoColor=ffffff)](./LICENSE)
[![doocs](https://img.shields.io/badge/org-join%20us-42b883?style=flat-square&logo=homeassistantcommunitystore&logoColor=ffffff)](https://doocs.github.io/#/?id=how-to-join)

This project systematically organizes core domain knowledge for Internet Java Engineers, covering [High Concurrency](#high-concurrency-architecture), [Distributed Systems](#distributed-systems), [High Availability](#high-availability-architecture), [Microservices](#microservices-architecture), and [Big Data Processing](#big-data-processing).

Feel free to check out [doocs/leetcode](https://github.com/doocs/leetcode) for algorithm interview preparation, and star [doocs/advanced-java](https://github.com/doocs/advanced-java) to stay up to date.

## High Concurrency Architecture

### [Message Queues](/docs/high-concurrency/mq-interview.md)

-   [Why use message queues? What are the pros and cons? What are the advantages/disadvantages of Kafka, ActiveMQ, RabbitMQ, and RocketMQ?](/docs/high-concurrency/why-mq.md)
-   [How to ensure high availability of message queues?](/docs/high-concurrency/how-to-ensure-high-availability-of-message-queues.md)
-   [How to prevent duplicate message consumption? (Ensuring consumer idempotency)](/docs/high-concurrency/how-to-ensure-that-messages-are-not-repeatedly-consumed.md)
-   [How to ensure reliable message transmission? (Handling message loss)](/docs/high-concurrency/how-to-ensure-the-reliable-transmission-of-messages.md)
-   [How to ensure message ordering?](/docs/high-concurrency/how-to-ensure-the-order-of-messages.md)
-   [How to solve message queue delay and expiration? What to do when message queue is full or millions of messages backlog?](/docs/high-concurrency/mq-time-delay-and-expired-failure.md)
-   [How would you design a message queue architecture from scratch?](/docs/high-concurrency/mq-design.md)

### [Search Engines](/docs/high-concurrency/es-introduction.md)

-   [How does Elasticsearch achieve distributed architecture?](/docs/high-concurrency/es-architecture.md)
-   [How do write and query operations work in Elasticsearch? How does underlying Lucene and inverted index work?](/docs/high-concurrency/es-write-query-search.md)
-   [How to optimize query performance in Elasticsearch for billions of records?](/docs/high-concurrency/es-optimizing-query-performance.md)
-   [What is the production deployment architecture of an Elasticsearch cluster?](/docs/high-concurrency/es-production-cluster.md)

### Caching & Redis

-   [How is caching used in real-world projects? What are the risks of misuse?](/docs/high-concurrency/why-cache.md)
-   [What are the differences between Redis and Memcached? What is Redis's threading model? Why is single-threaded Redis so fast?](/docs/high-concurrency/redis-single-thread-model.md)
-   [What data types does Redis support and when should each be used?](/docs/high-concurrency/redis-data-types.md)
-   [What are Redis expiration policies? How to implement LRU algorithm?](/docs/high-concurrency/redis-expiration-policies-and-lru.md)
-   [How to ensure high concurrency and high availability for Redis? What is Redis master-slave replication and Sentinel principle?](/docs/high-concurrency/how-to-ensure-high-concurrency-and-high-availability-of-redis.md)
-   [What does Redis master-slave architecture look like?](/docs/high-concurrency/redis-master-slave.md)
-   [How does Redis Sentinel cluster achieve high availability?](/docs/high-concurrency/redis-sentinel.md)
-   [What are Redis persistence mechanisms (RDB & AOF)? Pros and cons?](/docs/high-concurrency/redis-persistence.md)
-   [How does Redis Cluster work? How are keys addressed? Consistent hashing algorithm?](/docs/high-concurrency/redis-cluster.md)
-   [What are Cache Avalanche, Penetration, and Breakdown? How to prevent them?](/docs/high-concurrency/redis-caching-avalanche-and-caching-penetration.md)
-   [How to maintain double-write consistency between Redis cache and database?](/docs/high-concurrency/redis-consistence.md)
-   [What is Redis concurrency competition? How to solve it using CAS/optimistic locking?](/docs/high-concurrency/redis-cas.md)
-   [How is Redis deployed in production environments?](/docs/high-concurrency/redis-production-environment.md)
-   [How does Redis rehash process work?](/docs/high-concurrency/redis-rehash.md)

### Database Sharding

-   [Why do we need database sharding? Vertical vs horizontal sharding?](/docs/high-concurrency/database-shard.md)
-   [How to smoothly transition a non-sharded system to a sharded database system?](/docs/high-concurrency/database-shard-method.md)
-   [How to design a dynamic capacity scaling strategy for database sharding?](/docs/high-concurrency/database-shard-dynamic-expand.md)
-   [How to handle global primary key ID generation after sharding?](/docs/high-concurrency/database-shard-global-id-generate.md)

### Read-Write Separation

-   [How to implement MySQL read-write separation? Master-slave replication & lag handling?](/docs/high-concurrency/mysql-read-write-separation.md)

### High Concurrency System Design

-   [How to design a high concurrency system from scratch?](/docs/high-concurrency/high-concurrency-design.md)

## Distributed Systems

### [Interview Questions Series](/docs/distributed-system/distributed-system-interview.md)

### System Decomposition

-   [Why decompose monolithic systems? How to split services?](/docs/distributed-system/why-dubbo.md)

### Distributed Service Frameworks

-   [How does Dubbo work? Can services communicate if the registry goes down?](/docs/distributed-system/dubbo-operating-principle.md)
-   [What serialization protocols does Dubbo support? Hessian vs Protobuf?](/docs/distributed-system/dubbo-serialization-protocol.md)
-   [What are Dubbo load balancing and fault tolerance strategies?](/docs/distributed-system/dubbo-load-balancing.md)
-   [What is Dubbo SPI design philosophy?](/docs/distributed-system/dubbo-spi.md)
-   [How to perform service governance, fallbacks, retries, and timeout controls in Dubbo?](/docs/distributed-system/dubbo-service-management.md)
-   [How to design idempotent APIs in distributed services?](/docs/distributed-system/distributed-system-idempotency.md)
-   [How to guarantee API request sequencing in distributed systems?](/docs/distributed-system/distributed-system-request-sequence.md)
-   [How to design an RPC framework like Dubbo?](/docs/distributed-system/dubbo-rpc-design.md)
-   [What does 'P' (Partition Tolerance) mean in CAP Theorem?](/docs/distributed-system/distributed-system-cap.md)

### Distributed Locks

-   [What are common Zookeeper application scenarios?](/docs/distributed-system/zookeeper-application-scenarios.md)
-   [Designing distributed locks: Redis vs Zookeeper?](/docs/distributed-system/distributed-lock-redis-vs-zookeeper.md)

### Distributed Transactions

-   [How do distributed transactions work? 2PC, TCC, Saga, Local Message Tables, Reliable Messaging?](/docs/distributed-system/distributed-transaction.md)

### Distributed Sessions

-   [How to manage distributed Sessions in clustered deployments?](/docs/distributed-system/distributed-session.md)

## High Availability Architecture

-   [Introduction to Hystrix](/docs/high-availability/hystrix-introduction.md)
-   [E-Commerce Detail Page Architecture Design](/docs/high-availability/e-commerce-website-detail-page-architecture.md)
-   [Thread Pool Isolation in Hystrix](/docs/high-availability/hystrix-thread-pool-isolation.md)
-   [Semaphore Isolation in Hystrix](/docs/high-availability/hystrix-semphore-isolation.md)
-   [Fine-Grained Isolation Strategies](/docs/high-availability/hystrix-execution-isolation.md)
-   [Deep Dive into Hystrix Internal Execution Workflow](/docs/high-availability/hystrix-process.md)
-   [Optimizing Product Batch Query APIs with Request Caching](/docs/high-availability/hystrix-request-cache.md)
-   [Local Fallback Caching Mechanisms](/docs/high-availability/hystrix-fallback.md)
-   [Hystrix Circuit Breaker Principles](/docs/high-availability/hystrix-circuit-breaker.md)
-   [Rate Limiting and Thread Pool Sizing](/docs/high-availability/hystrix-thread-pool-current-limiting.md)
-   [Timeout Protection Mechanisms](/docs/high-availability/hystrix-timeout.md)
-   [Circuit Breaking & Fallback: Sentinel vs Hystrix Comparison](/docs/high-availability/sentinel-vs-hystrix.md)

## Microservices Architecture

-   [Overview of Microservices Architecture](/docs/micro-services/microservices-introduction.md)
-   [Migrating Monoliths to Microservices](/docs/micro-services/migrating-from-a-monolithic-architecture-to-a-microservices-architecture.md)
-   [Event-Driven Data Management in Microservices](/docs/micro-services/event-driven-data-management-for-microservices.md)
-   [Choosing Deployment Strategies for Microservices](/docs/micro-services/choose-microservice-deployment-strategy.md)
-   [Advantages and Disadvantages of Microservices](/docs/micro-services/advantages-and-disadvantages-of-microservice.md)
-   [Inter-Microservice Communication Mechanisms](/docs/micro-services/what's-microservice-how-to-communicate.md)
-   [Microservices Technology Stack](/docs/micro-services/micro-services-technology-stack.md)
-   [Microservices Governance Strategies](/docs/micro-services/micro-service-governance.md)
-   [Eureka Service Discovery & Registration Principles](/docs/micro-services/how-eureka-enable-service-discovery-and-service-registration.md)

## Big Data Processing

-   [How to find common URLs between two large URL files?](/docs/big-data/find-common-urls.md)
-   [How to find Top 100 most frequent words from massive log files?](/docs/big-data/find-top-100-words.md)
-   [How to find the most visited IP address on a given day?](/docs/big-data/find-top-1-ip.md)
-   [How to find non-repeating integers in massive datasets?](/docs/big-data/find-no-repeat-number.md)
-   [How to check whether a number exists in 4 billion numbers?](/docs/big-data/find-a-number-if-exists.md)
-   [How to query top hot search strings?](/docs/big-data/find-hotest-query-string.md)
-   [How to count distinct phone numbers in massive logs?](/docs/big-data/count-different-phone-numbers.md)
-   [How to find the median among 500 million numbers?](/docs/big-data/find-mid-value-in-500-millions.md)
-   [How to sort query strings by count frequency?](/docs/big-data/sort-the-query-strings-by-counts.md)
-   [How to find Top 500 ranked numbers?](/docs/big-data/find-rank-top-500-numbers.md)
-   [Common patterns and solutions for TopK Big Data problems](/docs/big-data/topk-problems-and-solutions.md)

## Stars Trend

<a href="https://github.com/doocs/advanced-java/stargazers" target="_blank"><img src="./images/starcharts.svg" alt="Stargazers over time" /></a>

---

## Doocs Community Projects

| #   | Project | Description |
| --- | ------- | ----------- |
| 1   | [advanced-java](https://github.com/doocs/advanced-java) | Complete Advanced Java Architecture & Engineering Guide. |
| 2   | [leetcode](https://github.com/doocs/leetcode) | LeetCode solutions in multiple programming languages. |
| 3   | [source-code-hunter](https://github.com/doocs/source-code-hunter) | Source code analysis for popular open-source frameworks. |
| 4   | [jvm](https://github.com/doocs/jvm) | In-depth JVM internal architecture and memory models. |
| 5   | [coding-interview](https://github.com/doocs/coding-interview) | Coding interview problem sets and technical solutions. |
| 6   | [md](https://github.com/doocs/md) | A clean, minimalist WeChat Markdown editor. |
| 7   | [technical-books](https://github.com/doocs/technical-books) | Curated list of recommended software engineering books. |

