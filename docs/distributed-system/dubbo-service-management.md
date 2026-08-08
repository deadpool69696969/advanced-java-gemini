# Microservice Governance, Degradation, and Retry Strategies in Dubbo

## Interview Question

How do you implement service governance, service degradation (mocking), failure retries, and timeout configurations using Dubbo?

## Analysis

In complex distributed microservice systems, thousands of microservices invoke one another continuously. Without proper **service governance**, **circuit breaking / degradation**, and **timeout/retry strategies**, isolated network glitches or service outages can quickly lead to cascading failures across the entire system.

---

## 1. Service Governance

### Calling Dependency Graph & Lineage Mapping
Distributed tracing systems (e.g. Apache SkyWalking, Zipkin) automatically capture inter-service RPC invocations, constructing dynamic topology maps to clarify dependencies and prevent circular references.

![dubbo-service-invoke-road](./images/dubbo-service-invoke-road.svg)

### Metrics Collection & Latency Profiling
- **Per-Interface SLA**: Tracks throughput, error rates, and latency percentiles (TP50, TP90, TP99) per method.
- **Distributed Tracing Latency**: Measures end-to-end request latency across the entire trace path.

### Access Control & Security
- Rate limiting, token bucket throttling, IP blacklisting/whitelisting, and service authentication.

---

## 2. Service Degradation (`mock`)

When a downstream dependency fails or times out, the calling service executes a fallback (`mock`) implementation to prevent thread exhaustion or user-facing crashes.

### Option A: Force / Fail Return Fixed Value
Configure `mock="return null"` or `mock="force:return empty"` in Dubbo references:

```xml
<dubbo:reference id="helloService" interface="com.example.HelloService" mock="return null" />
```

### Option B: Local Mock Class
Implement a dedicated Mock class named `[InterfaceName]Mock` in the same package:

```java
public class HelloServiceMock implements HelloService {
    @Override
    public String sayHello(String name) {
        // Fallback degradation logic
        return "Service temporarily unavailable, please try again later.";
    }
}
```

Enable the local mock class in the consumer XML / annotation configuration:

```xml
<dubbo:reference id="helloService" interface="com.example.HelloService" mock="true" />
```

---

## 3. Failure Retries and Timeout Configuration

### Configuration Example
```xml
<dubbo:reference id="orderService" 
                 interface="com.example.OrderService" 
                 timeout="2000" 
                 retries="2" />
```

### Key Parameters:
- **`timeout`**: Maximum duration (in milliseconds) the consumer waits for a provider response before timing out (e.g. `2000` ms).
- **`retries`**: Number of automatic retry attempts upon RPC failure or timeout.
  - **Read Operations**: Safe to configure retries (`retries="2"` or `3`).
  - **Non-Idempotent Write Operations**: Must be set to `retries="0"` to avoid duplicate execution.

