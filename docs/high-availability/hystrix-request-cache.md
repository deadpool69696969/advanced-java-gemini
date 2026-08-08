# Optimizing Batch Product Data Query Interfaces Using Request Cache Technology

The third step in the eight major steps of Hystrix command execution is checking whether the Request Cache has a cache hit.

First, let's introduce a concept called **Request Context**. Generally speaking, in a web application utilizing Hystrix, we use a filter to establish a request context for every incoming HTTP request. In other words, a single request corresponds to a single request context. Within this request context, we execute numerous pieces of code and invoke various downstream dependency services, some of which might even be called multiple times.

During a single request context, if multiple commands are executed with identical parameters and target the same interface, their results can be considered equivalent. In this scenario, we can cache the execution result of the first command in memory, allowing subsequent calls to that dependency within the same request context to retrieve the result directly from the memory cache.

The benefit of this approach is that it eliminates the need to repeatedly execute the exact same command within a single request context, **preventing redundant network requests and improving overall request performance**.

To give an example: suppose we make a request to fetch data for `productId` equal to `1`. Since there is no cache during the first invocation, the data is fetched from the product service, returning the latest results while simultaneously caching them in memory. If subsequent requests within the same request context ask for data where `productId` equals `1`, the data is retrieved directly from the cache.

![hystrix-request-cache](./images/hystrix-request-cache.png)

Both `HystrixCommand` and `HystrixObservableCommand` allow you to specify a cache key, enabling Hystrix to handle caching automatically. Subsequently, any repeated accesses within the same request context will directly fetch from the cache.

Next, let's look at how to use request cache technology in combination with a specific **business scenario**. Of course, the following code serves only as a basic demo.

Suppose we need to implement a **batch product data query** interface. In this implementation, we use a `HystrixCommand` to query data for multiple product IDs in a single batch. However, a potential issue arises: if the local Nginx cache expires and a new batch of cache data is fetched, the passed `productIds` might not be deduplicated—for example, `productIds=1,1,1,2,2`. This means duplicate product IDs may appear. Under our previous business logic, this would result in querying the product with `productId=1` three times and `productId=2` twice.

We can optimize this batch product query interface using request cache. That is, a single web request equals a single request context, ensuring that identical product queries are executed only once, while all subsequent duplicate queries are served from the request cache.

## Implementing and Registering the Hystrix Request Context Filter

Define the `HystrixRequestContextFilter` class by implementing the `Filter` interface.

```java
/**
 * Hystrix Request Context Filter
 */
public class HystrixRequestContextFilter implements Filter {

    @Override
    public void init(FilterConfig filterConfig) throws ServletException {

    }

    @Override
    public void doFilter(ServletRequest servletRequest, ServletResponse servletResponse, FilterChain filterChain) {
        HystrixRequestContext context = HystrixRequestContext.initializeContext();
        try {
            filterChain.doFilter(servletRequest, servletResponse);
        } catch (IOException | ServletException e) {
            e.printStackTrace();
        } finally {
            context.shutdown();
        }
    }

    @Override
    public void destroy() {

    }
}
```

Next, register this filter object in the Spring Boot application.

```java
@SpringBootApplication
public class EshopApplication {

    public static void main(String[] args) {
        SpringApplication.run(EshopApplication.class, args);
    }

    @Bean
    public FilterRegistrationBean filterRegistrationBean() {
        FilterRegistrationBean filterRegistrationBean = new FilterRegistrationBean(new HystrixRequestContextFilter());
        filterRegistrationBean.addUrlPatterns("/*");
        return filterRegistrationBean;
    }
}
```

## Overriding the `getCacheKey()` Method in the Command

Override the `getCacheKey()` method in `GetProductInfoCommand`. This ensures that the result of each request is placed into the Hystrix request context. Subsequent requests for data with the same `productId` will read directly from the cache without invoking the `run()` method again.

```java
public class GetProductInfoCommand extends HystrixCommand<ProductInfo> {

    private Long productId;

    private static final HystrixCommandKey KEY = HystrixCommandKey.Factory.asKey("GetProductInfoCommand");

    public GetProductInfoCommand(Long productId) {
        super(Setter.withGroupKey(HystrixCommandGroupKey.Factory.asKey("ProductInfoService"))
                .andCommandKey(KEY));
        this.productId = productId;
    }

    @Override
    protected ProductInfo run() {
        String url = "http://localhost:8081/getProductInfo?productId=" + productId;
        String response = HttpClientUtils.sendGetRequest(url);
        System.out.println("Calling interface to query product data, productId=" + productId);
        return JSONObject.parseObject(response, ProductInfo.class);
    }

    /**
     * The result of each request is bound to the Hystrix request context
     *
     * @return cacheKey the cache key
     */
    @Override
    public String getCacheKey() {
        return "product_info_" + productId;
    }

    /**
     * Clears the cache for a specific product ID
     *
     * @param productId product ID
     */
    public static void flushCache(Long productId) {
        HystrixRequestCache.getInstance(KEY,
                HystrixConcurrencyStrategyDefault.getInstance()).clear("product_info_" + productId);
    }
}
```

A `flushCache()` method is provided here for manual cache eviction during development.

## Invoking the Command in the Controller to Query Product Information

Within a single web request context, pass in a list of product IDs to query multiple product data records. A command is created for each `productId`.

If the ID list is not deduplicated, the second query for any duplicate IDs will directly hit the cache.

```java
@Controller
public class CacheController {

    /**
     * Batch request to query multiple product data records at once
     *
     * @param productIds comma-separated list of product IDs
     * @return response status
     */
    @RequestMapping("/getProductInfos")
    @ResponseBody
    public String getProductInfos(String productIds) {
        for (String productId : productIds.split(",")) {
            // Create a command for each productId
            GetProductInfoCommand getProductInfoCommand = new GetProductInfoCommand(Long.valueOf(productId));
            ProductInfo productInfo = getProductInfoCommand.execute();
            System.out.println("Is the result fetched from cache: " + getProductInfoCommand.isResponseFromCache());
        }

        return "success";
    }
}
```

## Initiating the Request

Call the interface to query information for multiple products.

```
http://localhost:8080/getProductInfos?productIds=1,1,1,2,2,5
```

In the console, we can observe the following output:

```
Calling interface to query product data, productId=1
Is the result fetched from cache: false
Is the result fetched from cache: true
Is the result fetched from cache: true
Calling interface to query product data, productId=2
Is the result fetched from cache: false
Is the result fetched from cache: true
Calling interface to query product data, productId=5
Is the result fetched from cache: false
```

The first query for `productId=1` invokes the underlying interface, meaning it is not fetched from the cache. Subsequent requests for `productId=1` are retrieved directly from the cache, significantly increasing efficiency.

## Evicting the Cache

We write an `UpdateProductInfoCommand` that manually invokes the previously defined `flushCache()` method to clear the cache after updating product information.

```java
public class UpdateProductInfoCommand extends HystrixCommand<Boolean> {

    private Long productId;

    public UpdateProductInfoCommand(Long productId) {
        super(HystrixCommandGroupKey.Factory.asKey("UpdateProductInfoGroup"));
        this.productId = productId;
    }

    @Override
    protected Boolean run() throws Exception {
        // Execute product information update here
        // ...

        // Then clear the cache
        GetProductInfoCommand.flushCache(productId);
        return true;
    }
}
```

As a result, subsequent requests to query this product will trigger an interface call to retrieve the latest product information on their first invocation.