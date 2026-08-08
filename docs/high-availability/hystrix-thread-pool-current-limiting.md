# Deep Dive into Hystrix Thread Pool Isolation and Interface Rate Limiting

In previous sections, we covered Hystrix's request caching, graceful fallback, and circuit breaker fast-fail mechanisms. In this section, we will discuss Hystrix's thread pool isolation and interface rate limiting in detail.

![hystrix-process](./images/hystrix-process.png)

Hystrix achieves rate limiting by determining whether a thread pool or semaphore is full. Requests exceeding the capacity are immediately rejected and routed to the fallback logic.

Rate limiting restricts the volume of access to backend services—such as MySQL, Redis, Zookeeper, and other middleware—to prevent excessive traffic from overwhelming and crashing those backend services.

## Design of Thread Pool Isolation Technology

Hystrix employs the **Bulkhead Partition** pattern to isolate resources for external dependencies, preventing failures in any single dependency from causing the entire service to crash.

**Bulkhead isolation** refers to dividing the interior of a ship into several compartments. If one or more compartments are damaged and take on water, the water is contained, preventing it from flowing throughout the entire vessel. This ensures the ship maintains sufficient buoyancy and stability, reducing the risk of sinking.

![bulkhead-partition](./images/bulkhead-partition.jpg)

Hystrix assigns a dedicated thread pool to each external dependency. Consequently, if calls to a specific dependency experience severe latency, only that dependency's thread pool will be exhausted, leaving other dependency calls unaffected.

## Scenarios for Hystrix Thread Pool Mechanism

-   Each service typically calls dozens of backend dependencies, often developed by different teams.
-   Each backend dependency provides its own client library (e.g., a Thrift dependency for Thrift-based services).
-   Client libraries are subject to frequent changes.
-   Client libraries may introduce new network request logic at any time.
-   Client libraries may include logic such as automatic retries, data parsing, or in-memory caching.
-   Client libraries are generally "black boxes" to the caller, including their implementation details, network access patterns, and default configurations.
-   In real-world production environments, callers are often surprised by unexpected changes in client libraries.
-   Even if the client library remains unchanged, the dependency service itself may undergo logical changes.
-   Some client libraries may pull in transitive dependencies that are incorrectly configured.
-   Most network requests are synchronous.
-   Failures and latency can occur within the client library code itself, not necessarily just during network transmission.

In short, you must assume that client libraries are unreliable and prone to change. Therefore, you must use forced isolation to ensure that the failure of any dependency does not impact the current service.

## Advantages of the Thread Pool Mechanism

-   Any dependency service can be isolated within its own thread pool; even if its resources are exhausted, it will not affect other service calls.
-   Services can introduce new dependencies at any time, as issues with the new dependency will not impact existing calls.
-   When a failed dependency recovers, the thread pool can be cleared to instantly restore service calls—a much simpler process than recovering from an exhausted Tomcat thread pool.
-   If a client library is misconfigured, the thread pool's health status (e.g., success/failure/rejection/timeout statistics) is reported in real-time, allowing for hot-swapping of configurations without downtime.
-   Based on the asynchronous nature of thread pools, you can build an asynchronous layer on top of synchronous calls.

In summary, the primary benefit is resource isolation, ensuring that the failure of any dependency service does not drag down the current service.

## Disadvantages of the Thread Pool Mechanism

-   The biggest drawback is the increased CPU overhead. In addition to the Tomcat threads, there are the thread pools managed by Hystrix.
-   Each command execution relies on an independent thread, involving queuing, scheduling, and context switching.
-   Netflix conducted an analysis of the overhead introduced by multi-threaded asynchrony. Comparing multi-threaded asynchronous calls with synchronous calls, they found that for the Netflix API (which processes 1 billion calls per day via Hystrix, with 40+ thread pools per service instance and ~10 threads per pool), the overhead added about 3ms of latency, with a maximum of under 10ms. Given the gains in availability and stability, this is considered acceptable.

You can use Hystrix's **semaphore** technology to limit concurrent access to a specific dependency, rather than limiting traffic via thread pool/queue size.

Semaphore technology can be used for rate limiting and traffic shaping, but it cannot be used to timeout or isolate services experiencing high latency.

If `execution.isolation.strategy` is set to `SEMAPHORE`, Hystrix will use the semaphore mechanism instead of the thread pool to limit access to dependencies. When using semaphores, if the underlying network call experiences severe latency, it cannot be timed out and will remain blocked. Once the number of requests exceeds the semaphore limit, rate limiting will trigger immediately.

## Interface Rate Limiting Demo

Assume a thread pool size of 8 and a waiting queue size of 10. We set a long timeout of 20 seconds.

Inside the command, we hardcode a sleep, for example, 3 seconds.

-   `withCoreSize`: Sets the thread pool size.
-   `withMaxQueueSize`: Sets the waiting queue size.
-   `withQueueSizeRejectionThreshold`: Used in conjunction with `withMaxQueueSize`; the effective queue size is the smaller of these two parameters.

If only the thread pool size is set and the queue parameters are not configured, the waiting queue is disabled.

```java
public class GetProductInfoCommand extends HystrixCommand<ProductInfo> {

    private Long productId;

    private static final HystrixCommandKey KEY = HystrixCommandKey.Factory.asKey("GetProductInfoCommand");

    public GetProductInfoCommand(Long productId) {
        super(Setter.withGroupKey(HystrixCommandGroupKey.Factory.asKey("ProductInfoService"))
                .andCommandKey(KEY)
                // Thread pool configuration
                .andThreadPoolPropertiesDefaults(HystrixThreadPoolProperties.Setter()
                        // Set thread pool size to 8
                        .withCoreSize(8)
                        // Set waiting queue size to 10
                        .withMaxQueueSize(10)
                        .withQueueSizeRejectionThreshold(12))
                .andCommandPropertiesDefaults(HystrixCommandProperties.Setter()
                        .withCircuitBreakerEnabled(true)
                        .withCircuitBreakerRequestVolumeThreshold(20)
                        .withCircuitBreakerErrorThresholdPercentage(40)
                        .withCircuitBreakerSleepWindowInMilliseconds(3000)
                        // Set timeout
                        .withExecutionTimeoutInMilliseconds(20000)
                        // Set max concurrent requests for fallback
                        .withFallbackIsolationSemaphoreMaxConcurrentRequests(30)));
        this.productId = productId;
    }

    @Override
    protected ProductInfo run() throws Exception {
        System.out.println("Calling interface to query product data, productId=" + productId);

        if (productId == -1L) {
            throw new Exception();
        }

        // Request will hang here for 3 seconds
        if (productId == -2L) {
            TimeUtils.sleep(3);
        }

        String url = "http://localhost:8081/getProductInfo?productId=" + productId;
        String response = HttpClientUtils.sendGetRequest(url);
        System.out.println(response);
        return JSONObject.parseObject(response, ProductInfo.class);
    }

    @Override
    protected ProductInfo getFallback() {
        ProductInfo productInfo = new ProductInfo();
        productInfo.setName("Degraded Product");
        return productInfo;
    }
}
```

We simulate 25 requests. The first 8 requests will hang for 3 seconds when calling the interface. The next 10 requests will enter the waiting queue. The final 7 requests will be immediately rejected and routed to the fallback logic.

```java
@SpringBootTest
@RunWith(SpringRunner.class)
public class RejectTest {

    @Test
    public void testReject() {
        for (int i = 0; i < 25; ++i) {
            new Thread(() -> HttpClientUtils.sendGetRequest("http://localhost:8080/getProductInfo?productId=-2")).start();
        }
        // Prevent main thread from finishing early
        TimeUtils.sleep(50);
    }
}
```

From the execution results, we can clearly see 7 "Degraded Product" outputs. This is the result of requests exceeding the combined capacity of the thread pool and the queue, leading to immediate rejection.

```c
ProductInfo(id=null, name=Degraded Product, price=null, pictureList=null, specification=null, service=null, color=null, size=null, shopId=null, modifiedTime=null, cityId=null, cityName=null, brandId=null, brandName=null)
ProductInfo(id=null, name=Degraded Product, price=null, pictureList=null, specification=null, service=null, color=null, size=null, shopId=null, modifiedTime=null, cityId=null, cityName=null, brandId=null, brandName=null)
ProductInfo(id=null, name=Degraded Product, price=null, pictureList=null, specification=null, service=null, color=null, size=null, shopId=null, modifiedTime=null, cityId=null, cityName=null, brandId=null, brandName=null)
ProductInfo(id=null, name=Degraded Product, price=null, pictureList=null, specification=null, service=null, color=null, size=null, shopId=null, modifiedTime=null, cityId=null, cityName=null, brandId=null, brandName=null)
ProductInfo(id=null, name=Degraded Product, price=null, pictureList=null, specification=null, service=null, color=null, size=null, shopId=null, modifiedTime=null, cityId=null, cityName=null, brandId=null, brandName=null)
ProductInfo(id=null, name=Degraded Product, price=null, pictureList=null, specification=null, service=null, color=null, size=null, shopId=null, modifiedTime=null, cityId=null, cityName=null, brandId=null, brandName=null)
Calling interface to query product data, productId=-2
Calling interface to query product data, productId=-2
Calling interface to query product data, productId=-2
Calling interface to query product data, productId=-2
Calling interface to query product data, productId=-2
Calling interface to query product data, productId=-2
Calling interface to query product data, productId=-2
Calling interface to query product data, productId=-2
ProductInfo(id=null, name=Degraded Product, price=null, pictureList=null, specification=null, service=null, color=null, size=null, shopId=null, modifiedTime=null, cityId=null, cityName=null, brandId=null, brandName=null)
{"id": -2, "name": "iphone7", "price": 5599, "pictureList":"a.jpg,b.jpg", "specification": "iphone7 specs", "service": "iphone7 service", "color": "red,white,black", "size": "5.5", "shopId": 1, "modifiedTime": "2017-01-01 12:00:00", "cityId": 1, "brandId": 1}
// Subsequent output shows normal product information...
// ...
```