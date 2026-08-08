# Deep Dive into Hystrix Circuit Breaker Execution Principles

### State Machine

The Hystrix circuit breaker has three states: Closed, Open, and Half-Open. The transition relationships among the three states are as follows:

![hystrix-circuit-breaker-state-machine](./images/hystrix-circuit-breaker-state-machine.svg)

1. `Closed`: The circuit breaker is closed, and requests to downstream services pass through normally.
2. `Open`: The circuit breaker is open, blocking calls to downstream services and directly routing to the Fallback logic.
3. `Half-Open`: The circuit breaker is in a half-open state: [SleepWindowInMilliseconds](#circuitBreaker.sleepWindowInMilliseconds).

### [Enabled](https://github.com/Netflix/Hystrix/wiki/Configuration#circuitbreakerenabled)

```java
HystrixCommandProperties.Setter()
    .withCircuitBreakerEnabled(boolean)
```

Controls whether the circuit breaker is active, including tracking the health of dependency calls and determining whether to trigger a circuit break when exceptions are excessive. The default value is `true`.

### [circuitBreaker.requestVolumeThreshold](https://github.com/Netflix/Hystrix/wiki/Configuration#circuitbreakerrequestvolumethreshold)

```java
HystrixCommandProperties.Setter()
    .withCircuitBreakerRequestVolumeThreshold(int)
```

Indicates the minimum number of requests required within a statistical **sliding time window (this parameter is also crucial, as explained below)** to potentially trigger a circuit break. The default value is 20. **Traffic passing through the Hystrix circuit breaker can only trigger a circuit break after exceeding a certain threshold.** For example, if it requires at least 20 requests passing through the circuit breaker within 10 seconds, but only 19 requests actually pass through, the circuit breaker will not evaluate whether to trip, even if all 19 requests fail.

### [circuitBreaker.errorThresholdPercentage](https://github.com/Netflix/Hystrix/wiki/Configuration#circuitBreaker.errorThresholdPercentage)

```java
HystrixCommandProperties.Setter()
    .withCircuitBreakerErrorThresholdPercentage(int)
```

Represents the error percentage threshold required to trigger a circuit break. The default value is 50(%).

#### [circuitBreaker.sleepWindowInMilliseconds](https://github.com/Netflix/Hystrix/wiki/Configuration#circuitbreakersleepwindowinmilliseconds)

```java
HystrixCommandProperties.Setter()
    .withCircuitBreakerSleepWindowInMilliseconds(int)
```

When the circuit breaker transitions from Closed to Open, all requests passing through the circuit breaker will be short-circuited during the subsequent `SleepWindowInMilliseconds` period. Backend services are not invoked, and requests directly route to the Fallback degradation mechanism. The default value is 5000(ms).

After this parameter's time elapses, the circuit breaker transitions to the `Half-Open` state, allowing a single request to pass through to test whether normal calls can resume. If the call succeeds, it automatically recovers, and the circuit breaker transitions back to the Closed state.

### [ForceOpen](https://github.com/Netflix/Hystrix/wiki/Configuration#circuitbreakerforceopen)

```java
HystrixCommandProperties.Setter()
    .withCircuitBreakerForceOpen(boolean)
```

If set to `true`, forces the circuit breaker open, effectively acting as a manual circuit break and manual fallback. The default value is `false`.

### [ForceClosed](https://github.com/Netflix/Hystrix/wiki/Configuration#circuitbreakerforceclosed)

```java
HystrixCommandProperties.Setter()
    .withCircuitBreakerForceClosed(boolean)
```

If set to `true`, forces the circuit breaker closed, effectively stopping the circuit breaker manually and enforcing manual recovery. The default value is `false`.

### Metrics Statistics

Closely cooperating with the Hystrix circuit breaker is another essential component—**Metrics**. The most critical parameters in the metrics component are the sliding window ([metrics.rollingStats.timeInMilliseconds](https://github.com/Netflix/Hystrix/wiki/Configuration#metricsrollingstatstimeinmilliseconds)) and buckets ([metrics.rollingStats.numBuckets](https://github.com/Netflix/Hystrix/wiki/Configuration#metricsrollingstatsnumbuckets)). Here, we quote [a blog post](https://zhenbianshu.github.io/2018/09/hystrix_configuration_analysis.html) to explain the sliding window (with a default value of 10000 ms):

> A passenger sits in a window seat of a moving train. A row of tall poplar trees is planted along both sides of the highway where the train travels. As the train moves forward, the poplar trees by the roadside quickly slide past the window. If we use each tree to represent a request and the train's movement to represent the passage of time, then this train window represents a typical sliding window, and the poplar trees visible to the passenger through the window correspond to the data Hystrix needs to collect.

Hystrix does not collect statistics for every single passing request. Instead, it divides the entire sliding window evenly into `numBuckets` parts and gathers statistics as each time slice passes. **The circuit breaker status is evaluated to determine whether to open only after a complete time window has elapsed.** Please refer to the example below.

## Practical Demo

### HystrixCommand Configuration Parameters

Configure the Setter circuit breaker parameters in `GetProductInfoCommand`.

-   A minimum of 20 requests within the sliding window is required to potentially trigger a circuit break.
-   A circuit break is triggered when the error rate reaches 40%.
-   Within 3000ms after a circuit break, all requests are rejected and directly fall back, without calling the `run()` method. After 3000ms, the state transitions to half-open.

In the `run()` method, we check whether `productId` is `-1`. If so, we throw an exception directly. By writing it this way, we can pass `productId=-1` during testing to **simulate a service execution exception**.

In the fallback logic, we simply return a fallback product.

```java
public class GetProductInfoCommand extends HystrixCommand<ProductInfo> {

    private Long productId;

    private static final HystrixCommandKey KEY = HystrixCommandKey.Factory.asKey("GetProductInfoCommand");

    public GetProductInfoCommand(Long productId) {
        super(Setter.withGroupKey(HystrixCommandGroupKey.Factory.asKey("ProductInfoService"))
                .andCommandKey(KEY)
                .andCommandPropertiesDefaults(HystrixCommandProperties.Setter()
                        // Whether to allow the circuit breaker to function
                        .withCircuitBreakerEnabled(true)
                        // Minimum number of requests in the sliding window required to trigger a circuit break
                        .withCircuitBreakerRequestVolumeThreshold(20)
                        // Error percentage required to trigger a circuit break, default is 50%
                        .withCircuitBreakerErrorThresholdPercentage(40)
                        // Time duration to directly reject requests after a circuit break before entering half-open state, default is 5000ms
                        .withCircuitBreakerSleepWindowInMilliseconds(3000)));
        this.productId = productId;
    }

    @Override
    protected ProductInfo run() throws Exception {
        System.out.println("Calling interface to query product data, productId=" + productId);

        if (productId == -1L) {
            throw new Exception();
        }

        String url = "http://localhost:8081/getProductInfo?productId=" + productId;
        String response = HttpClientUtils.sendGetRequest(url);
        return JSONObject.parseObject(response, ProductInfo.class);
    }

    @Override
    protected ProductInfo getFallback() {
        ProductInfo productInfo = new ProductInfo();
        productInfo.setName("Fallback Product");
        return productInfo;
    }
}
```

### Circuit Breaker Test Class

In our test class, the first 30 requests pass `productId=-1`, followed by a 3-second sleep, and then the next 70 requests pass `productId=1`.

```java
@SpringBootTest
@RunWith(SpringRunner.class)
public class CircuitBreakerTest {

    @Test
    public void testCircuitBreaker() {
        String baseURL = "http://localhost:8080/getProductInfo?productId=";

        for (int i = 0; i < 30; ++i) {
            // Passing -1 throws an exception, triggering the fallback logic
            HttpClientUtils.sendGetRequest(baseURL + "-1");
        }

        TimeUtils.sleep(3);
        System.out.println("After sleeping...");

        for (int i = 31; i < 100; ++i) {
            // Passing 1 invokes normal service calls
            HttpClientUtils.sendGetRequest(baseURL + "1");
        }
    }
}
```

### Test Results

From the test results, we can clearly observe the entire process of system circuit breaking and recovery.

```java
Calling interface to query product data, productId=-1
ProductInfo(id=null, name=Fallback Product, price=null, pictureList=null, specification=null, service=null, color=null, size=null, shopId=null, modifiedTime=null, cityId=null, cityName=null, brandId=null, brandName=null)
// ...
// The above result is repeatedly printed 20 times


ProductInfo(id=null, name=Fallback Product, price=null, pictureList=null, specification=null, service=null, color=null, size=null, shopId=null, modifiedTime=null, cityId=null, cityName=null, brandId=null, brandName=null)
// ...
// The above result is repeatedly printed 8 times


// After sleeping for 3s
Calling interface to query product data, productId=1
ProductInfo(id=1, name=iPhone 7, price=5599.0, pictureList=a.jpg,b.jpg, specification=iPhone 7 specs, service=iPhone 7 after-sales, color=Red,White,Black, size=5.5, shopId=1, modifiedTime=2017-01-01 12:00:00, cityId=1, cityName=null, brandId=1, brandName=null)
// ...
// The above result is repeatedly printed 69 times
```

For the first 30 requests, we passed `productId` as `-1`, so exceptions were thrown during service execution. We configured that a circuit break is triggered when at least 20 requests pass through the circuit breaker and the error rate exceeds 40%. Therefore, after 21 interface calls—each throwing an exception and invoking the fallback—the circuit breaker was tripped open after the 21st request.

The subsequent 9 requests did not execute the `run()` method, meaning the following message was not printed:

```c
Calling interface to query product data, productId=-1
```

Instead, they directly routed to the fallback logic by executing `getFallback()`.

After sleeping for 3 seconds, we passed `productId` as `1` for the subsequent 70 requests. Since we previously configured the circuit breaker to transition to the `half-open` state after 3000ms, Hystrix attempted to execute the request. Finding it successful, the circuit breaker closed, allowing all subsequent requests to be processed normally.

### References

1. [Hystrix issue 1459](https://github.com/Netflix/Hystrix/issues/1459)
2. [Hystrix Metrics](https://github.com/Netflix/Hystrix/wiki/Configuration#metrics)