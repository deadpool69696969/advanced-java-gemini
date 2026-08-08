# How to Choose a Technology: Sentinel or Hystrix?

Sentinel is a lightweight, high-availability traffic control component for distributed service architectures, developed by Alibaba's middleware team and officially open-sourced in July 2018. Sentinel focuses primarily on traffic, helping users improve service stability through dimensions such as traffic shaping, circuit breaking and degradation, and system load protection. You might ask: What are the similarities and differences between Sentinel and the commonly used circuit breaking and degradation library, Netflix Hystrix? This article compares Sentinel and Hystrix from the perspectives of resource and execution models, isolation design, circuit breaking/degradation, and real-time metric statistics, aiming to assist developers in making informed technical decisions.

Sentinel Project URL: https://github.com/alibaba/Sentinel

## General Overview

Let's first look at the official description of Hystrix:

> Hystrix is a library that helps you control the interactions between these distributed services by adding latency tolerance and fault tolerance logic. Hystrix does this by isolating points of access between the services, stopping cascading failures across them, and providing fallback options, all of which improve your system’s overall resiliency.

As you can see, Hystrix focuses on fault tolerance mechanisms primarily through isolation and circuit breaking. Calls that time out or are tripped by the circuit breaker fail fast and can provide fallback options.

In contrast, Sentinel focuses on:

-   Diverse traffic control
-   Circuit breaking and degradation
-   System load protection
-   Real-time monitoring and a dedicated console

The two address different problem spaces. Let's compare them in detail.

## Common Features

### 1. Comparison of Resource and Execution Models

Hystrix's resource model uses the Command pattern, encapsulating calls to external resources and fallback logic into a command object (`HystrixCommand` or `HystrixObservableCommand`). Its underlying execution is implemented based on RxJava. When creating each Command, you must specify a `commandKey` and `groupKey` (to distinguish resources) as well as the corresponding isolation strategy (thread pool isolation or semaphore isolation). In thread pool isolation mode, you must configure parameters for the thread pool (name, capacity, queue timeout, etc.), and the Command will execute within the specified thread pool according to the defined fault tolerance strategy. In semaphore isolation mode, you configure the maximum concurrency, and Hystrix limits concurrent calls when the Command executes.

**Note**: For a detailed introduction and code demonstrations of Hystrix, please refer to the detailed explanation in the [High Availability Architecture](./README.md) section of this project.

Sentinel's design is simpler. Compared to the Hystrix Command's strong dependency on isolation rules, Sentinel's resource definitions are more loosely coupled with rule configurations. Hystrix Commands are tightly coupled to isolation rules because these rules directly dictate how the Command executes. During execution, Hystrix parses the Command's isolation rules to create an RxJava Scheduler and schedules execution on it. If it is thread pool mode, the underlying thread pool is the one configured; if it is semaphore mode, it is simply wrapped into a Scheduler that executes on the current thread.

Sentinel is different. When developing, you only need to consider whether a method or block of code requires protection; the specific protection mechanism can be modified dynamically and in real-time at any moment.

Starting from version `0.1.1`, Sentinel supports annotation-based resource definition, allowing you to specify exception handling and fallback functions via annotation parameters. Sentinel provides diverse ways to configure rules. Beyond registering rules directly into memory via the `loadRules` API, users can register various external data sources to provide dynamic rules. Users can dynamically change rule configurations based on the system's real-time status, and the data source will push these changes to Sentinel for immediate effect.

### 2. Comparison of Isolation Design

Isolation is one of Hystrix's core features. Hystrix provides two isolation strategies: thread pool isolation (`Bulkhead Pattern`) and semaphore isolation, with **thread pool isolation** being the most recommended and commonly used. Hystrix's thread pool isolation creates separate thread pools for different resources, ensuring that service calls occur in distinct pools. When thread pools experience queuing or timeouts, they can fail fast and provide fallback mechanisms. The benefit of thread pool isolation is high isolation, allowing for the handling of a specific resource's thread pool without affecting others. However, the cost is significant overhead from thread context switching, which has a notable impact on low-latency calls.

In practice, however, thread pool isolation does not always provide substantial benefits. Its most direct impact is the fragmentation of machine resources. Consider a common scenario: using Hystrix within a Servlet container like Tomcat. Tomcat itself already manages a large number of threads (potentially dozens or over a hundred). Adding individual thread pools for each Hystrix resource results in a very high total thread count (hundreds), leading to significant context-switching overhead. Furthermore, while the thorough isolation of the thread pool mode allows Hystrix to handle queuing and timeouts for different resources separately, these are actually issues that timeout-based circuit breaking and traffic control should address. If a component possesses timeout-based circuit breaking and traffic control capabilities, thread pool isolation becomes less necessary.

Hystrix's semaphore isolation limits the concurrency of calls to a specific resource. This isolation is very lightweight, as it only limits concurrency rather than explicitly creating thread pools, resulting in lower overhead while still being effective. The downside is that it cannot automatically degrade slow calls; it must wait for the client to time out, which may still lead to cascading blocking.

Sentinel provides semaphore isolation functionality through traffic control based on concurrent thread counts. Combined with response-time-based circuit breaking and degradation, it can automatically degrade when the average response time of an unstable resource is high, preventing excessive slow calls from exhausting concurrency and impacting the entire system.

### 3. Comparison of Circuit Breaking and Degradation

Both Sentinel and Hystrix implement circuit breaking based on the `Circuit Breaker Pattern`. Both support circuit breaking based on failure ratios (exception ratios): when calls reach a certain volume and the failure ratio hits a set threshold, the circuit trips, and all calls to that resource are blocked until a specified time window passes, after which it heuristically recovers. As mentioned, Sentinel also supports circuit breaking based on average response time, which can automatically trip the circuit when service response times remain high, rejecting more requests until recovery after a period. This prevents cascading blocking caused by extremely slow calls.

### 4. Comparison of Real-time Metric Statistics Implementation

Both Hystrix and Sentinel implement real-time metric statistics based on sliding windows. Versions of Hystrix prior to 1.5 used a sliding window implemented via a circular array, updating statistics for each bucket using locks combined with CAS operations. Starting with Hystrix 1.5, the implementation was refactored, abstracting metric statistics into a reactive stream for easier consumption. The underlying layer was transformed into an RxJava-based event-driven model, where events are published upon successful/failed/timed-out service calls, and real-time metric streams are obtained through a series of transformations and aggregations for consumption by circuit breakers or Dashboards.

Sentinel currently abstracts a Metric statistics interface, allowing for different underlying implementations. The default implementation is a sliding window based on `LeapArray`, with the potential to introduce reactive streams or other implementations in the future as needed.

## Sentinel Features

In addition to the shared features mentioned above, Sentinel offers the following unique capabilities:

### 1. Lightweight and High Performance

As a full-featured, high-availability traffic control component, Sentinel's core (`sentinel-core`) has no extra dependencies and is less than 200KB when packaged, making it extremely lightweight. Developers can safely include `sentinel-core` without worrying about dependency conflicts. Simultaneously, Sentinel provides various extension points, allowing users to easily extend it according to their needs and integrate it seamlessly.

The performance overhead introduced by Sentinel is minimal. Significant impact (around 5% - 10%) only occurs when the business QPS on a single machine exceeds 250,000; at lower QPS levels, the overhead is almost negligible.

### 2. Traffic Control

Sentinel can perform traffic control on resource calls based on different invocation relationships and various runtime metrics (such as QPS, concurrent calls, system load, etc.), shaping random traffic into a manageable form.

Sentinel supports diverse traffic shaping strategies to automatically adjust traffic when QPS is too high. Common strategies include:

-   **Direct Rejection Mode**: Excess requests are rejected immediately.
-   **Slow-Start Warm-Up Mode**: When traffic surges, this controls the rate of traffic passage, allowing it to increase gradually to the threshold limit over a set period. This gives a "cold" system time to warm up, preventing it from being overwhelmed.
    ![Slow-Start-Preheating-Mode](./images/Slow-Start-Preheating-Mode.jpg)

-   **Rate Limiter Mode**: Implemented using the Leaky Bucket algorithm, this mode strictly controls the time interval between requests. Accumulated requests are queued, and requests exceeding the timeout duration are rejected. Sentinel also supports flow control based on invocation relationships, including caller-based, entry-based, and associated-flow-based limiting. Relying on Sentinel's powerful invocation chain statistics, it provides precise flow control across different dimensions.
    ![Homogenizer-mode](./images/Homogenizer-mode.jpg)

Currently, Sentinel's support for asynchronous invocation chains is limited, and future versions will focus on improving this.

### 3. System Load Protection

Sentinel provides protection at the system level, with load protection algorithms inspired by TCP BBR. When system load is high, continuing to allow requests can lead to system crashes and unresponsiveness. In a cluster environment, network load balancers might forward traffic intended for one machine to others. If those machines are also at a tipping point, this additional traffic can cause them to crash as well, eventually leading to the failure of the entire cluster. To address this, Sentinel provides a protection mechanism that balances incoming traffic with system load, ensuring the system processes the maximum number of requests within its capacity.

![BRP](./images/BRP.jpg)

### 4. Real-time Monitoring and Console

Sentinel provides an HTTP API for retrieving real-time monitoring information, such as invocation chain statistics, cluster node information, and rule data. If users are using Spring Boot/Spring Cloud with the Sentinel Spring Cloud Starter, they can easily access runtime information (such as dynamic rules) via exposed Actuator Endpoints. In the future, Sentinel will support standardized metric monitoring APIs, facilitating integration with various monitoring and visualization systems like Prometheus and Grafana.

The Sentinel Dashboard provides features such as machine discovery, rule configuration, real-time monitoring, and invocation chain visualization, making it very convenient for users to monitor and configure their systems.

![Sentinel-Dashboard](./images/Sentinel-Dashboard.jpg)

### 5. Ecosystem

Sentinel has already been adapted for Servlet, Dubbo, Spring Boot/Spring Cloud, gRPC, and more. Users simply need to include the corresponding dependencies and perform simple configurations to enjoy Sentinel's high-availability traffic protection. Future versions will adapt to more common frameworks and provide cluster traffic protection capabilities for Service Mesh.

## Summary

| # | Sentinel | Hystrix |
| :--- | :--- | :--- |
| Isolation Strategy | Semaphore isolation | Thread pool isolation / Semaphore isolation |
| Circuit Breaking Strategy | Based on response time or failure ratio | Based on failure ratio |
| Real-time Metric Implementation | Sliding window | Sliding window (based on RxJava) |
| Rule Configuration | Supports multiple data sources | Supports multiple data sources |
| Extensibility | Multiple extension points | Plugin-based |
| Annotation Support | Supported | Supported |
| Flow Limiting | Based on QPS, supports invocation-based limiting | Not supported |
| Traffic Shaping | Supports slow-start, rate limiter modes | Not supported |
| System Load Protection | Supported | Not supported |
| Console | Out-of-the-box; supports rule config, second-level monitoring, machine discovery, etc. | Incomplete |
| Framework Adaptations | Servlet, Spring Cloud, Dubbo, gRPC | Servlet, Spring Cloud Netflix |