# Redis Expiration Policies and Eviction Mechanisms (LRU)

## Interview Question

What expiration policies and eviction algorithms does Redis support? How do you implement an LRU cache in Java?

## Deep Dive & Analysis

### 1. Redis Key Expiration Policies

Redis combines **Periodic Deletion** and **Lazy Deletion** to purge expired keys:

- **Periodic Deletion**: Every 100ms, Redis randomly samples a subset of keys configured with TTLs and purges expired ones. (Random sampling avoids full key-space traversal overhead).
- **Lazy Deletion**: When a client accesses a key, Redis checks its TTL. If expired, Redis deletes the key and returns `nil`.

### 2. Redis Memory Eviction Policies

When memory usage reaches the `maxmemory` threshold, Redis enforces memory eviction policies:

- `noeviction`: Returns write errors when memory limits are reached.
- **`allkeys-lru`** *(Recommended)*: Evicts the least recently used keys across all keys.
- `volatile-lru`: Evicts least recently used keys only among keys with configured TTLs.
- `allkeys-random`: Randomly evicts keys across all keys.
- `volatile-random`: Randomly evicts keys among those with configured TTLs.
- `volatile-ttl`: Evicts keys with the shortest remaining TTLs first.

### 3. Java LRU Cache Implementation Example

An LRU cache can be implemented in Java using `LinkedHashMap` with access-order tracking:

```java
import java.util.LinkedHashMap;
import java.util.Map;

public class LRUCache<K, V> extends LinkedHashMap<K, V> {
    private final int capacity;

    public LRUCache(int capacity) {
        super(capacity, 0.75f, true); // true enables access-order tracking
        this.capacity = capacity;
    }

    @Override
    protected boolean removeEldestEntry(Map.Entry<K, V> eldest) {
        return size() > capacity;
    }
}
```
