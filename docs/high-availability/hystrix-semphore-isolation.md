# Implementing Resource Isolation via Hystrix Semaphore Mechanism

One of the core features in Hystrix is **resource isolation**. The most critical problem it solves is isolating calls to multiple dependency services into their respective resource pools. This prevents calls to a specific dependency service from consuming all of a service's thread resources due to latency or failures in that dependency's interface. Once a service's thread resources are exhausted, it can lead to service crashes or even cause the failure to cascade across the system.

Hystrix implements resource isolation primarily through two techniques:

-   Thread Pool
-   Semaphore

By default, Hystrix uses the thread pool mode.

We have already discussed thread pool technology; this section focuses on implementing resource isolation via the semaphore mechanism, as well as the differences between these two techniques and their specific application scenarios.

## Semaphore Mechanism

Semaphore-based resource isolation acts as a "gatekeeper" or switch. For example, if the semaphore size for Service A is set to 10, it means only 10 Tomcat threads are allowed to access Service A concurrently. Any additional requests will be rejected, thereby achieving resource isolation and rate-limiting protection.

![hystrix-semphore](./images/hystrix-semphore.png)

## Differences Between Thread Pool and Semaphore

Thread pool isolation does not mean controlling threads of a web container like Tomcat directly. In a stricter sense, Hystrix thread pool isolation controls the *execution* of Tomcat threads. When the Hystrix thread pool is full, it ensures that Tomcat threads are not "hung" (blocked) due to latency or failures in dependency service calls. Other Tomcat threads will not be stuck and can return quickly to handle other tasks.

Thread pool isolation uses Hystrix's own threads to execute calls, whereas semaphore isolation allows Tomcat threads to call the dependency service directly. The semaphore is simply a checkpoint; it only allows a specific number of Tomcat threads to pass through and execute the logic.

![hystrix-semphore-thread-pool](./images/hystrix-semphore-thread-pool.png)

**Applicable Scenarios**:

-   **Thread Pool Technology**: Suitable for the vast majority of scenarios, such as making network requests to dependency services where you need to control call timeouts (capturing timeout exceptions).
-   **Semaphore Technology**: Suitable for scenarios where you are not accessing an external dependency, but rather internal complex business logic. If the internal code does not involve any network requests, simple semaphore rate limiting is sufficient because there is no need to capture timeout-related issues.

## Simple Semaphore Demo

What is a suitable business scenario for semaphores?

Generally, a cache service might store small amounts of extremely frequently accessed data in its own local memory.

For example, after retrieving product data, we often need to determine the geographical location, province, city, or seller information. This might be stored in local memory, such as a simple `Map`. For this type of logic that directly accesses local memory, it is appropriate to use a semaphore for simple isolation.

The advantages are that you don't need to manage thread pools, you don't need to worry about timeouts, and there is no thread context switching. Using semaphores for isolation results in relatively higher performance.

Suppose this is a local cache where we can get a `cityName` via a `cityId`.

```java
public class LocationCache {
    private static Map<Long, String> cityMap = new HashMap<>();

    static {
        cityMap.put(1L, "Beijing");
    }

    /**
     * Get cityName via cityId
     *
     * @param cityId City ID
     * @return City Name
     */
    public static String getCityName(Long cityId) {
        return cityMap.get(cityId);
    }
}
```

Write a `GetCityNameCommand` and set the strategy to **SEMAPHORE**. The `run()` method retrieves the local cache. Our goal is to apply resource isolation to the code that accesses the local cache.

```java
public class GetCityNameCommand extends HystrixCommand<String> {

    private Long cityId;

    public GetCityNameCommand(Long cityId) {
        // Set semaphore isolation strategy
        super(Setter.withGroupKey(HystrixCommandGroupKey.Factory.asKey("GetCityNameGroup"))
                .andCommandPropertiesDefaults(HystrixCommandProperties.Setter()
                        .withExecutionIsolationStrategy(HystrixCommandProperties.ExecutionIsolationStrategy.SEMAPHORE)));

        this.cityId = cityId;
    }

    @Override
    protected String run() {
        // Code to be isolated via semaphore
        return LocationCache.getCityName(cityId);
    }
}
```

At the interface layer, by creating a `GetCityNameCommand`, passing the `cityId`, and calling the `execute()` method, the code that retrieves the local `cityName` cache will be protected by semaphore resource isolation.

```java
@RequestMapping("/getProductInfo")
@ResponseBody
public String getProductInfo(Long productId) {
    HystrixCommand<ProductInfo> getProductInfoCommand = new GetProductInfoCommand(productId);

    // Execute via command to get the latest product data
    ProductInfo productInfo = getProductInfoCommand.execute();

    Long cityId = productInfo.getCityId();

    GetCityNameCommand getCityNameCommand = new GetCityNameCommand(cityId);
    // The code to get local memory (cityName) will be resource-isolated by the semaphore
    String cityName = getCityNameCommand.execute();

    productInfo.setCityName(cityName);

    System.out.println(productInfo);
    return "success";
}
```