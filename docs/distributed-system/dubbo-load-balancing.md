# Dubbo Load Balancing and Cluster Fault Tolerance Strategies

## Interview Question

What load balancing and cluster fault tolerance strategies does Dubbo support? How does Dubbo handle dynamic proxies?

## Analysis

When an RPC consumer makes a call, Dubbo must:
1. Choose an instance out of multiple healthy provider nodes (**Load Balancing**).
2. Handle failures if the target instance throws an exception or times out (**Cluster Fault Tolerance**).
3. Intercept local interface invocations and turn them into network requests (**Dynamic Proxy**).

---

## 1. Dubbo Load Balancing Strategies

### `RandomLoadBalance` (Default)
- **Weight-based Random Selection**: Assigns random selection probability proportional to instance weight.
- **Algorithm**: Map weights onto a contiguous 1D coordinate spectrum $[0, \sum W_i)$. Pick a random number $r \in [0, \sum W_i)$ and select the provider interval where $r$ falls.
- Higher performance instances get larger weight intervals and proportionally higher traffic.

### `RoundRobinLoadBalance`
- **Weighted Round-Robin**: Distributes requests across instances sequentially according to weight ratios. Smooth weighted round-robin prevents bursty traffic targeting a single high-weight instance.

### `LeastActiveLoadBalance`
- **Weighted Least-Active**: Routes requests to providers with the fewest active inflight requests (`active` count).
- A lower active count indicates a faster provider with higher processing capacity.

### `ConsistentHashLoadBalance`
- **Consistent Hashing**: Hashes request parameters (e.g. `order_id`) onto a 32-bit hash ring. Requests with identical arguments land on the exact same provider node. Virtual nodes prevent hot-spotting upon node failures.

---

## 2. Dubbo Cluster Fault Tolerance Strategies

When an RPC call fails, Dubbo provides 6 cluster fault tolerance modes:

### `Failover` (Default)
- **Automatic Failover & Retry**: Automatically retries alternative provider instances upon RPC error/timeout. Ideal for idempotent read operations.
- **Config**: `<dubbo:reference retries="2" />`

### `Failfast`
- **Fail Fast**: Fails immediately on the first RPC attempt and throws an exception. Ideal for non-idempotent write operations (e.g., placing an order).

### `Failsafe`
- **Ignore Failures**: Silently catches exceptions and logs a warning. Ideal for non-critical side effects like audit logging or metrics collection.

### `Failback`
- **Failback Background Retry**: Records failed requests locally and periodically retries them in a background timer. Ideal for message queue publishing or asynchronous updates.

### `Forking`
- **Parallel Invocation**: Invokes multiple provider instances in parallel and returns as soon as the first instance responds successfully. Ideal for low-latency reads at the cost of higher CPU/network resource consumption.
- **Config**: `forks="2"`

### `Broadcast`
- **Broadcast All**: Sequentially invokes every provider instance in the cluster. Fails if any node throws an exception. Ideal for clearing local caches or updating node configuration across all instances.

---

## 3. Dubbo Dynamic Proxy Strategy

- **Javassist** (Default): Uses Javassist bytecode manipulation to generate high-performance proxy classes directly in memory.
- **JDK Dynamic Proxy**: Can be configured via SPI if desired (`proxy="jdk"`).

