# Redis Data Types and Practical Use Cases

## Interview Question

What core data types does Redis support, and what are their typical production use cases?

## Core Redis Data Types

### 1. Strings
- **Description**: Binary-safe strings up to 512 MB.
- **Use Cases**: Basic key-value caching, session storage, distributed locks (`SET key val NX EX 30`), atomic counters (`INCRBY`).

### 2. Hashes
- **Description**: Field-value pairs representing structured domain objects.
- **Use Cases**: Caching user profiles, cart items, or entity attributes (`HSET user:1001 name "Alice" age 30`).

### 3. Lists
- **Description**: Doubly linked lists maintaining insertion order.
- **Use Cases**: Activity feeds, timelines, simple FIFO queues (`LPUSH` / `RPOP`), pagination via `LRANGE`.

### 4. Sets
- **Description**: Unordered collections of unique strings.
- **Use Cases**: Unique IP tracking, tag clouds, set operations (intersections `SINTER`, unions `SUNION`, differences `SDIFF` for common friends/followers).

### 5. Sorted Sets (ZSet)
- **Description**: Collections of unique elements ordered by a floating-point score.
- **Use Cases**: Real-time leaderboards (`ZADD board 95 "user_1"`), rate limiters, priority queues (`ZREVRANGE`).

### Advanced Types
- **Bitmaps**: Compact bit arrays for user check-in tracking and active user metrics.
- **HyperLogLog**: Probabilistic cardinality estimation for high-volume unique visitor counts (UV) with fixed 12 KB memory footprint.
- **Geospatial (GEO)**: Storing longitude/latitude coordinates for location-based proximity queries (`GEORADIUS`).
- **Streams**: Append-only log data structure for consumer-group messaging.
