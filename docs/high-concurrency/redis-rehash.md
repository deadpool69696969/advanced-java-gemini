# The Redis Rehash Process

## Interview Question

Can you explain the Redis rehash process?

## Interviewer Intent

While this is a nuanced Redis internal detail, explaining Redis rehash alongside Java `HashMap` or `ConcurrentHashMap` resharding demonstrates strong low-level systems knowledge.

Because Redis operates as a high-performance single-threaded in-memory store holding millions of keys, rehash operations must be non-blocking. Understanding incremental rehash explains how Redis maintains sub-millisecond latencies during hash table expansion.

## Deep Dive & Analysis

Redis stores key-value pairs in a dictionary (`dict`), implemented via hash tables (`dictht`).

The internal C structure of a Redis dictionary:

```c
typedef struct dict {
    dictType *type;     // Type-specific functions
    void *privdata;     // Private data
    dictht ht[2];       // Two hash tables (ht[0] primary, ht[1] secondary for rehash)
    long rehashidx;     // Rehash index tracker (-1 when rehash is inactive)
    int iterators;      // Active iterator count
} dict;
```

### Hash Table Expansion / Contraction

1. **Allocate Memory**:
   - For expansion, memory is allocated for `ht[1]` to the smallest power of 2 that is $\ge$ `ht[0].used` $\times 2$.
   - For contraction, `ht[1]` is sized to the smallest power of 2 that is $\ge$ `ht[0].used`.

2. **Incremental (Progressive) Rehash**:
   - Rehousing millions of keys in a single operation would freeze Redis thread execution. Therefore, Redis performs **incremental rehash**.
   - During active rehash (`rehashidx != -1`), every read, write, update, or delete command on `dict` migrates all entries at bucket index `rehashidx` from `ht[0]` to `ht[1]`, incrementing `rehashidx`.
   - Additionally, background cron tasks (`serverCron`) incrementally migrate hash buckets in small time slices.
   - Once all buckets are migrated, `ht[1]` becomes `ht[0]`, `ht[1]` is reset, and `rehashidx` is set back to `-1`.
