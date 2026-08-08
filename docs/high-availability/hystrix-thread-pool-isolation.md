# Resource Isolation with Hystrix Thread Pools

[In the previous section](./e-commerce-website-detail-page-architecture.md), we mentioned that if caches expire starting from Nginx, Nginx directly calls the product service via the cache service to fetch the latest product data (discussed based on our e-commerce project context). Call latency could potentially exhaust the cache service's resources. Here, we will discuss how to implement resource isolation using Hystrix thread pool technology.

Resource isolation means isolating all requests sent to a specific dependent service within a single dedicated resource pool, ensuring they do not consume resources allocated to other services. For instance, even if concurrent incoming calls to a product service reach 1,000, but only 10 threads are assigned to the product service's thread pool, at most 10 threads will be used to execute those requests. High latency in the product service will not drain all internal thread resources in Tomcat.

To achieve resource isolation, Hystrix provides an abstraction called `Command`. This is the most fundamental resource isolation technique in Hystrix.

## Fetching Single Records with HystrixCommand

By encapsulating calls to the product service inside a `HystrixCommand` and assigning a key (such as `GetProductInfoCommandGroup` below), we can define a dedicated thread pool. Every call to the product service will only consume resources from this specific pool without starving other thread pools.

```java
public class GetProductInfoCommand extends HystrixCommand<ProductInfo> {

    private Long productId;

    public GetProductInfoCommand(Long productId) {
        super(HystrixCommandGroupKey.Factory.asKey("GetProductInfoCommandGroup"));
        this.productId = productId;
    }

    @Override
    protected ProductInfo run() {
        String url = "http://localhost:8081/getProductInfo?productId=" + productId;
        // Call product service interface
        String response = HttpClientUtils.sendGetRequest(url);
        return JSONObject.parseObject(response, ProductInfo.class);
    }
}
```

In the cache service interface, we instantiate and execute the Command based on `productId` to retrieve the product data.

```java
@RequestMapping("/getProductInfo")
@ResponseBody
public String getProductInfo(Long productId) {
    HystrixCommand<ProductInfo> getProductInfoCommand = new GetProductInfoCommand(productId);

    // Execute via command to fetch the latest product data
    ProductInfo productInfo = getProductInfoCommand.execute();
    System.out.println(productInfo);
    return "success";
}
```

The `execute()` method above executes synchronously. Alternatively, calling `queue()` triggers asynchronous execution: it places the command in the thread pool's wait queue and immediately returns a `Future` object, allowing you to perform other tasks before retrieving the result via `Future.get()`.

## Batch Fetching Data with HystrixObservableCommand

All requests fetching product data can be bound to the same thread pool. We execute the command on a Hystrix thread using `HystrixObservableCommand`, where multiple `productInfo` objects corresponding to batch `productId`s are fetched concurrently.

```java
public class GetProductInfosCommand extends HystrixObservableCommand<ProductInfo> {

    private String[] productIds;

    public GetProductInfosCommand(String[] productIds) {
        // Bound to the same thread pool
        super(HystrixCommandGroupKey.Factory.asKey("GetProductInfoGroup"));
        this.productIds = productIds;
    }

    @Override
    protected Observable<ProductInfo> construct() {
        return Observable.unsafeCreate((Observable.OnSubscribe<ProductInfo>) subscriber -> {

            for (String productId : productIds) {
                // Batch fetch product data
                String url = "http://localhost:8081/getProductInfo?productId=" + productId;
                String response = HttpClientUtils.sendGetRequest(url);
                ProductInfo productInfo = JSONObject.parseObject(response, ProductInfo.class);
                subscriber.onNext(productInfo);
            }
            subscriber.onCompleted();

        }).subscribeOn(Schedulers.io());
    }
}
```

In the cache service interface, given a comma-separated ID string, we invoke Hystrix API methods via `HystrixObservableCommand` to fetch all product data.

```java
public String getProductInfos(String productIds) {
    String[] productIdArray = productIds.split(",");
    HystrixObservableCommand<ProductInfo> getProductInfosCommand = new GetProductInfosCommand(productIdArray);
    Observable<ProductInfo> observable = getProductInfosCommand.observe();

    observable.subscribe(new Observer<ProductInfo>() {
        @Override
        public void onCompleted() {
            System.out.println("Finished fetching all product data");
        }

        @Override
        public void onError(Throwable e) {
            e.printStackTrace();
        }

        /**
         * Callback invoked every time a record is retrieved
         * @param productInfo
         */
        @Override
        public void onNext(ProductInfo productInfo) {
            System.out.println(productInfo);
        }
    });
    return "success";
}
```

Let's step back and look at how Hystrix thread pool technology achieves resource isolation:

![hystrix-thread-pool-isolation](./images/hystrix-thread-pool-isolation.png)

When cache misses occur starting from Nginx, Nginx calls the product service via the cache service. If the cache service thread pool limit is 10, at most 10 threads will be used to invoke the product service. Even if the product service fails or hangs, at most 10 threads in the cache service will be blocked, leaving all remaining Tomcat threads available to handle other requests and services.
