# Caching Patterns and Strategies

## Interview Question

How is caching used in your application? Why do you use caching, and what problems can arise if caching is mismanaged?

## Interviewer Intent

This fundamental question checks whether you understand the underlying trade-offs of caching rather than blindly applying Redis in every system.

## Deep Dive & Analysis

### Why Use Caching?

Caching primarily addresses two core challenges: **High Performance** and **High Concurrency**.

#### High Performance

For computationally expensive database queries requiring complex joins or aggregations (e.g., taking 600ms), caching the computed result as a key-value pair in Redis allows subsequent requests to fetch the data in ~2ms (a 300x speedup).

#### High Concurrency

Relational databases like MySQL struggle under high concurrent write/read pressure (a single MySQL instance typically experiences degraded response times above 2,000 QPS). In contrast, in-memory caches like Redis easily sustain 50,000–100,000+ QPS per node, absorbing heavy traffic spikes and protecting backend databases.

### Potential Drawbacks & Risks of Caching

Introducing a cache layer adds system complexity and potential failure modes:

- [Cache-Database Consistency Issues](./redis-consistence.md)
- [Cache Avalanche, Penetration, and Breakdown](./redis-caching-avalanche-and-caching-penetration.md)
- [Cache Concurrency & Race Conditions](./redis-cas.md)
