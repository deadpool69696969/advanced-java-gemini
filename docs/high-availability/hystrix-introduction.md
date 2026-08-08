# Building High-Availability Architecture with Hystrix

Reference: [Hystrix Home](https://github.com/Netflix/Hystrix/wiki#what).

## What is Hystrix?

In a distributed system, every service typically calls many other services—these invoked services are referred to as **dependent services**. In distributed environments, failures in dependent services are expected occurrences.

Hystrix allows us to control inter-service communications in distributed systems, introducing **latency control** and **fault tolerance mechanisms** for dependency failures.

Hystrix isolates dependent services via **resource isolation**, preventing a failure in one service from cascading across all inter-service invocations in the entire system. At the same time, Hystrix provides a fallback mechanism when failures occur.

**In summary, Hystrix helps us improve the overall availability and stability of distributed systems through these techniques.**

## History of Hystrix

Hystrix is a framework designed for high availability assurance. The API team at Netflix (a leading video streaming platform) began working on improving system availability and resilience in 2011, and Hystrix evolved out of those efforts.

By 2012, Hystrix matured and stabilized, leading many other teams across Netflix beyond the API team to adopt it.

Today, billions of inter-service calls occur daily within Netflix through the Hystrix framework, significantly contributing to the overall availability and reliability of the platform.

[In November 2018, Hystrix announced on its GitHub homepage that it was entering maintenance mode and no longer adding new features, recommending active open-source alternatives for new projects](https://github.com/Netflix/Hystrix/blob/master/README.md#hystrix-status). The transition to maintenance mode in no way diminishes its value. On the contrary, Hystrix inspired many architectural concepts, and its core concepts remain foundational for understanding high-availability service design.

## Hystrix Design Principles

- **Control and fault tolerance**: Provide protection against call latencies and execution failures when invoking dependent services.
- **Prevent cascading failures**: Stop failures in a single dependency from spreading across the entire distributed system (e.g., preventing a failure in one service from bringing down upstream services).
- **Fast failure & fast recovery**: Support `fail-fast` and quick recovery mechanisms.
- **Graceful degradation**: Support fallback mechanisms for elegant service degradation.
- **Operational visibility**: Support near real-time monitoring, alerting, and operational management.

Consider an example:

In a distributed system, Service A depends on Service B, and Service B depends on Services C, D, and E. Suppose the system thread limit is set to 100 threads. Under normal conditions, 40 threads concurrently call Service C, while 30 threads each call D and E.

Normally, calling Service C takes only 20ms. However, if Service C experiences a failure (such as severe latency or total downtime), threads calling C will be hung for ~2 seconds. As requests flood in, all 40 threads become blocked, and subsequent incoming requests drain remaining thread resources to call C, blocking those as well. This exhausts Service B's thread pool, rendering it unable to handle any new requests and potentially crashing Service B entirely under high thread contention. This failure inevitably cascades to Service A, causing Service A to crash as well.

![service-invoke-road](./images/dubbo-service-invoke-road.svg)

Hystrix introduces resource isolation—for instance, capping Service B to a maximum of 40 threads when calling Service C. Even if those 40 threads become hung, the remaining 60 threads continue operating normally, ensuring that the rest of the system remains stable and responsive.

## Detailed Hystrix Design Principles

- Prevent any single dependency from exhausting all container resources (such as Tomcat's thread pool).
- Avoid request queuing and backlogs by leveraging rate limiting and `fail fast` to isolate faults.
- Provide fallback mechanisms to handle failures gracefully.
- Use resource isolation patterns such as `bulkhead` (compartmentalization), `swimlane` (isolation channels), and `circuit breaker` mechanisms to limit the blast radius of dependency failures.
- Boost incident discovery speed through near real-time telemetry, monitoring, and alerting.
- Boost incident mitigation speed using near real-time dynamic **hot re-configuration** of runtime properties.
- Guard against all failure vectors during service invocations, rather than just network-level outages.
