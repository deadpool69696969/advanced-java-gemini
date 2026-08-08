# Fine-Grained Control of Hystrix Isolation Strategies

Hystrix provides two strategies for implementing resource isolation:

- Thread pool isolation
- Semaphore isolation

Fine-grained controls can be applied to both strategies.

## execution.isolation.strategy

Specifies the resource isolation strategy for `HystrixCommand.run()`: `THREAD` or `SEMAPHORE`. One is based on thread pools; the other is based on semaphores.

```java
// to use thread isolation
HystrixCommandProperties.Setter().withExecutionIsolationStrategy(ExecutionIsolationStrategy.THREAD)

// to use semaphore isolation
HystrixCommandProperties.Setter().withExecutionIsolationStrategy(ExecutionIsolationStrategy.SEMAPHORE)
```

In the thread pool mechanism, each command runs in a separate thread, and rate limiting is governed by the thread pool size. In the semaphore mechanism, commands run directly within the calling thread (e.g., Tomcat request thread), and rate limiting is governed by semaphore capacity.

### Choosing Between Thread Pool and Semaphore Isolation

- **Default strategy**: Thread pool isolation (`THREAD`).
- **Thread pool benefits**: Ideal for network interactions—if remote requests time out, the calling thread avoids getting blocked.
- **Semaphore scenarios**: Best suited for ultra-high concurrency scenarios where each service instance processes hundreds of QPS. Setting up thread pools for such high throughput would consume excessive thread resources. Semaphores provide lightweight throttling without thread context switches. Semaphores are typically recommended for pure in-memory business logic services that involve no network IO.

## command key & command group

When using thread pool isolation, how should we organize **dependent services**, **service interfaces**, and **thread pools**?

Every command can be assigned a `command key` (name) and a `command group`.

```java
private static final Setter cachedSetter = Setter.withGroupKey(HystrixCommandGroupKey.Factory.asKey("ExampleGroup"))
                                                 .andCommandKey(HystrixCommandKey.Factory.asKey("HelloWorld"));

public CommandHelloWorld(String name) {
    super(cachedSetter);
    this.name = name;
}
```

A `command group` is an important concept: by default, a thread pool is defined per command group, and telemetry/alerting metrics are aggregated at the command group level. All requests in the same command group execute within the same thread pool.

## command thread pool

A `ThreadPoolKey` represents a `HystrixThreadPool`, used for unified monitoring, statistics, and caching. The default `ThreadPoolKey` matches the `command group` name. Every command is bound to the thread pool corresponding to its `ThreadPoolKey`.

If you prefer not to use the command group name directly, you can manually configure a custom `ThreadPoolKey`:

```java
private static final Setter cachedSetter = Setter.withGroupKey(HystrixCommandGroupKey.Factory.asKey("ExampleGroup"))
                                                 .andCommandKey(HystrixCommandKey.Factory.asKey("HelloWorld"))
                                                 .andThreadPoolKey(HystrixThreadPoolKey.Factory.asKey("HelloWorldPool"));

public CommandHelloWorld(String name) {
    super(cachedSetter);
    this.name = name;
}
```

## Relationship Between Command Key, Command Group, and Thread Pool

- **command key**: Represents a specific type of command, typically mapping to an individual interface of a downstream dependency.
- **command group**: Represents a downstream dependent service. Logically, a downstream service exposes multiple interfaces (each mapping to a command key). The command group aggregates call volume, success rates, timeout counts, and failure rates across its member command keys to monitor service health. **As a best practice, a thread pool is recommended per downstream service, and command keys belong to the same thread pool by default.**

For example: suppose Service A receives ~100 total QPS across all interfaces, and Service B calls Service A. If Service B is deployed across 10 instances, each instance maps a command group to downstream Service A. Allocating a thread pool size of ~10 per instance accommodates Service B's ~100 QPS load.

However, if interfaces exposed by a downstream service have drastically different traffic patterns or latencies, you may want fine-grained resource isolation within that command group. **In other words, assign different thread pools to different interfaces of the same service.**

```
command key -> command group

command key -> custom thread pool key
```

Logically, multiple command keys belong to one command group for aggregated monitoring, while having separate thread pools to isolate resources and enforce independent rate limits.

Simply put: if a command key requires its own thread pool, assign it a custom `thread pool key`.

## coreSize

Sets the core thread pool size (default is 10). A core size of 10 is usually sufficient for most standard interfaces.

```java
HystrixThreadPoolProperties.Setter().withCoreSize(int value);
```

## queueSizeRejectionThreshold

If all 10 threads in a pool are busy, incoming requests enter a wait queue. Once the queue reaches capacity, subsequent requests are rejected immediately, triggering fallback logic to return fast.

![hystrix-thread-pool-queue](./images/hystrix-thread-pool-queue.png)

Controls the dynamic rejection threshold when the queue fills up. Because `maxQueueSize` cannot be changed at runtime, `queueSizeRejectionThreshold` provides dynamic, hot-reconfigurable queue sizing.

```java
HystrixThreadPoolProperties.Setter().withQueueSizeRejectionThreshold(int value);
```

## execution.isolation.semaphore.maxConcurrentRequests

Sets the maximum allowable concurrency when using the `SEMAPHORE` strategy. Requests exceeding this threshold are rejected immediately.

This setting functions similarly to thread pool core sizing, but operates with lower framework overhead and higher throughput due to the absence of thread context switches.

The default value is 10. Keep this limit conservative—if set too high during a latency spike, it can quickly exhaust container threads in Tomcat.

```java
HystrixCommandProperties.Setter().withExecutionIsolationSemaphoreMaxConcurrentRequests(int value);
```
