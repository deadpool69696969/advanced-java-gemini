# Fallback Degradation Mechanism via Local Cache

Hystrix invokes the fallback degradation mechanism under the following four circumstances:

- The circuit breaker is open.
- The resource pool is full (thread pool + queue / semaphore).
- Hystrix encounters an exception when calling interfaces or accessing external dependencies (such as MySQL, Redis, ZooKeeper, Kafka, etc.).
- Calls to external dependencies take too long, throwing a `TimeoutException`.

## Two Classic Fallback Degradation Strategies

- **In-Memory Cache Data**<br>
  In the fallback logic, you can maintain an in-memory cache (like Ehcache with LRU eviction). If external dependency calls fail, the fallback attempts to retrieve cached data directly from memory.

- **Default Values**<br>
  In the fallback logic, you can also directly return a static default value.

In `HystrixCommand`, fallback logic is defined by implementing `getFallback()`; in `HystrixObservableCommand`, it is implemented via `resumeWithFallback()`.

Let's walk through a simple example demonstrating how fallback degradation works.

**Scenario**: Suppose we have product data containing a `brandId`. Under normal operation: upon fetching product data, we call the brand service interface using `brandId` to retrieve the latest `brandName`.

If the brand service is unavailable, we attempt to retrieve slightly stale cached data from local memory as a fallback.

## Step 1: Retrieving Local Cache Data

Below is the implementation for local brand cache lookup:

```java
/**
 * Local cache for brand names
 */
public class BrandCache {

    private static Map<Long, String> brandMap = new HashMap<>();

    static {
        brandMap.put(1L, "Nike");
    }

    /**
     * Get brandName by brandId
     *
     * @param brandId Brand ID
     * @return Brand name
     */
    public static String getBrandName(Long brandId) {
        return brandMap.get(brandId);
    }
}
```

## Step 2: Implement GetBrandNameCommand

In `GetBrandNameCommand`, the `run()` method normally invokes the remote brand service interface to retrieve the brand name. If the call fails or throws an exception, Hystrix automatically routes execution to the fallback mechanism.

Here, we **simulate an interface error** by explicitly throwing an exception inside `run()`.

Inside `getFallback()`, we define our **fallback logic** to fetch brand data directly from local memory.

```java
/**
 * Command to fetch brand names
 */
public class GetBrandNameCommand extends HystrixCommand<String> {

    private Long brandId;

    public GetBrandNameCommand(Long brandId) {
        super(Setter.withGroupKey(HystrixCommandGroupKey.Factory.asKey("BrandService"))
                .andCommandKey(HystrixCommandKey.Factory.asKey("GetBrandNameCommand"))
                .andCommandPropertiesDefaults(HystrixCommandProperties.Setter()
                        // Set maximum concurrent fallback requests
                        .withFallbackIsolationSemaphoreMaxConcurrentRequests(15)));
        this.brandId = brandId;
    }

    @Override
    protected String run() throws Exception {
        // Normal logic: Call remote brand service interface to fetch brand name
        // On failure/exception: Hystrix routes execution to fallback
        
        // Simulate interface call failure
        throw new Exception("Simulated brand service failure");
    }

    @Override
    protected String getFallback() {
        return BrandCache.getBrandName(brandId);
    }
}
```

`withFallbackIsolationSemaphoreMaxConcurrentRequests` sets the maximum allowable concurrent fallback execution requests (default is 10, throttled via semaphore). Requests exceeding this limit will be rejected immediately.

## Step 3: Call Interface in CacheController

In `CacheController`, we extract `brandId` from `productInfo`, then instantiate and execute `GetBrandNameCommand` to fetch `brandName`. Since `run()` throws an exception, Hystrix invokes `getFallback()` to return the fallback response seamlessly.

```java
@Controller
public class CacheController {

    @RequestMapping("/getProductInfo")
    @ResponseBody
    public String getProductInfo(Long productId) {
        HystrixCommand<ProductInfo> getProductInfoCommand = new GetProductInfoCommand(productId);

        ProductInfo productInfo = getProductInfoCommand.execute();
        Long brandId = productInfo.getBrandId();

        HystrixCommand<String> getBrandNameCommand = new GetBrandNameCommand(brandId);

        // Execution throws an exception and routes to fallback
        String brandName = getBrandNameCommand.execute();
        productInfo.setBrandName(brandName);

        System.out.println(productInfo);
        return "success";
    }
}
```

This completes the demonstration of Hystrix fallback degradation.
