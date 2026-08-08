# Cache Avalanche, Cache Penetration, and Cache Breakdown

## Interview Question

What are cache avalanche, cache penetration, and cache breakdown? What happens when Redis crashes, and how do you design systems to mitigate these failure modes?

## Deep Dive & Analysis

### 1. Cache Avalanche

Cache avalanche occurs when the caching layer fails completely (e.g., Redis cluster crash) or when a massive number of cached keys expire simultaneously. High-volume read traffic (e.g., 5,000 QPS) bypasses the cache and floods the relational database directly, crashing the primary database.

![redis-caching-avalanche](./images/redis-caching-avalanche.svg)

#### Mitigation Strategies

- **Pre-event (High Availability)**: Deploy Redis in Sentinel or Cluster mode with multi-AZ replication to prevent single points of failure.
- **In-event (Circuit Breaking & Rate Limiting)**: Use local in-memory caches (e.g., Guava Cache / Caffeine) combined with rate limiters and circuit breakers (e.g., Resilience4j or Sentinel) to throttle requests reaching MySQL.
- **Post-event (Fast Recovery)**: Enable Redis persistence (AOF/RDB) for rapid data reload upon service restoration.

### 2. Cache Penetration

Cache penetration occurs when requests query keys that exist neither in the cache nor in the backend database (e.g., malicious requests querying negative or non-existent IDs).

![redis-caching-penetration](./images/redis-caching-penetration.svg)

#### Mitigation Strategies

- **Cache Null Values**: When a database lookup returns empty, cache a dummy or null indicator (`SET -999 UNKNOWN`) with a short expiration time (e.g., 5 minutes) to block repeated hits.
- **Bloom Filters**: Place a Bloom Filter ahead of the cache to check key existence probabilities before executing database queries.

![redis-caching-avoid-penetration](./images/redis-caching-penetration.svg)

### 3. Cache Breakdown (Hotspot Key Invalidation)

Cache breakdown occurs when an extremely high-traffic "hotspot" key expires, causing concurrent requests to simultaneously miss the cache and hit the backend database.

#### Mitigation Strategies

- **Logical Expiration / Never Expire**: Set hotspot keys with no expiration or use logical timestamp checks refreshed asynchronously by background worker jobs.
- **Distributed Locks**: Use distributed locks (`Redlock` or Redis `SETNX`) so only a single thread rebuilds the cache value while concurrent threads wait for the cache update.
