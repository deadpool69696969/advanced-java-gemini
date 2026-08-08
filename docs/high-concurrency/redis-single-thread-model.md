# Redis Single-Threaded Event Model

## Interview Question

What is the difference between Redis and Memcached? What is Redis's thread model, and why does its single-threaded architecture achieve high performance?

## Deep Dive & Analysis

### Redis vs. Memcached

| Feature | Redis | Memcached |
| :--- | :--- | :--- |
| **Data Types** | Strings, Lists, Sets, Hashes, Sorted Sets, Bitmaps, HyperLogLogs, Geospatial | Simple Key-Value Strings |
| **Clustering** | Native Redis Cluster | Client-side sharding |
| **Threading** | Single-threaded reactor loop (IO multi-threaded since v6.0) | Multi-threaded |
| **Persistence** | RDB snapshots & AOF logging | In-memory only (no persistence) |

### Redis Single-Threaded Reactor Model

Redis utilizes a file event handler (`file event handler`) built around I/O multiplexing (such as `epoll` or `kqueue`) to handle network socket events concurrently on a single main thread.

![Redis-single-thread-model](./images/redis-single-thread-model.svg)

#### Event Handling Workflow

1. Network sockets generate file events (`AE_READABLE` / `AE_WRITABLE`).
2. The I/O multiplexer listens on multiple sockets and queues active event sockets into a memory queue.
3. The file event dispatcher dequeues sockets and delegates them to specific handlers (connection handler, command request handler, command reply handler).

### Why Single-Threaded Redis is Fast

- **Pure In-Memory Operations**: Memory access latencies are measured in nanoseconds.
- **Non-blocking I/O Multiplexing**: Efficient event loop avoids thread blocking.
- **Zero Thread Switching Overhead**: Eliminates CPU context switching and lock contention overhead.

### Multi-threading in Redis 6.0+

Redis 6.0 introduced optional multi-threaded I/O specifically for parsing network protocols and reading/writing network socket buffers. Core command execution remains single-threaded to preserve simple transactional guarantees.
