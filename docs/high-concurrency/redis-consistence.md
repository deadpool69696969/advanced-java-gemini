# Cache and Database Consistency Strategies

## Interview Question

How do you maintain consistency between Redis cache and the primary database in high-concurrency environments?

## Deep Dive & Analysis

### Cache Aside Pattern

The standard caching pattern for web applications:

- **Read Operations**: Query cache first. On miss, query the primary database, write result to cache, and return response.
- **Write/Update Operations**: Update primary database first, then **delete (invalidate)** the corresponding cache key.

#### Why Delete Instead of Update Cache?

Deleting cached entries is a **lazy calculation strategy**. Recomputing complex cache values on every database write wastes CPU and memory resources if data is written frequently but read infrequently.

### Handling Concurrency Race Conditions

In high-concurrency scenarios, race conditions between concurrent read and write operations can reintroduce stale data:

1. Thread A updates database and deletes cache.
2. Thread B reads cache (misses), queries stale database row.
3. Thread A completes database update.
4. Thread B writes stale row back into cache.

#### Delayed Double Delete Strategy

To handle race conditions:

```java
public void updateData(String key, Object value) {
    updateDatabase(key, value);
    deleteCache(key);
    
    // Execute second asynchronous invalidation after a brief delay
    executorService.schedule(() -> deleteCache(key), 500, TimeUnit.MILLISECONDS);
}
```

#### Change Data Capture (CDC) with Canal / Debezium

Alternatively, tail MySQL binary logs via CDC tools (such as Alibaba Canal or Debezium) to publish mutation events to Kafka and invalidate Redis keys asynchronously, fully decoupling application code from cache invalidation timing.
