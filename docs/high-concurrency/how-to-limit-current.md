# How to Implement Rate Limiting? How is it Done in Practice? Specific Implementations?

## What is Rate Limiting?

> Rate limiting can be considered a form of service degradation. It involves restricting the input and output traffic of a system to protect it. Generally, a system's throughput can be measured. To ensure stable operation, once a defined threshold is reached, traffic must be throttled or handled using specific measures—such as delayed processing, rejection, or partial rejection.

## Rate Limiting Methods

### Counter

#### Implementation

Controls the number of requests within a fixed unit of time.

```java

import java.util.concurrent.atomic.AtomicInteger;

public class Counter {
    /**
     * Maximum access count
     */
    private final int limit = 10;
    /**
     * Timeout interval
     */
    private final long timeout = 1000;
    /**
     * Request timestamp
     */
    private long time;
    /**
     * Current counter
     */
    private AtomicInteger reqCount = new AtomicInteger(0);

    public boolean limit() {
        long now = System.currentTimeMillis();
        if (now < time + timeout) {
            // Within the unit of time
            reqCount.addAndGet(1);
            return reqCount.get() <= limit;
        } else {
            // Outside the unit of time
            time = now;
            reqCount = new AtomicInteger(0);
            return true;
        }
    }
}
```

**Disadvantages:**

Suppose a request occurs at 00:01, no further requests are sent between 00:01 and 00:58, and the remaining `n-1` requests (where `n` is the limit) are sent at 00:59. If `n` requests are then sent at 00:01 of the next minute, a total of `2n - 1` requests arrive within 2 seconds.

If the limit is 60 requests per minute and the system can handle 1 request per second, a user sending 60 requests at 00:59 and 60 requests at 01:00 results in 120 requests in 2 seconds (60 requests per second), which far exceeds the threshold.

### Sliding Window

#### Implementation

The sliding window improves upon the counter method by adding a finer time granularity. A one-minute window is divided into several equal segments (e.g., 6 segments of 10 seconds each), with an independent counter for each. Requests are incremented in the counter corresponding to the current segment. The higher the number of segments, the more precise the rate limiting statistics.

```java
package com.example.demo1.service;

import java.util.Iterator;
import java.util.Random;
import java.util.concurrent.ConcurrentLinkedQueue;
import java.util.stream.IntStream;

public class TimeWindow {
    private ConcurrentLinkedQueue<Long> queue = new ConcurrentLinkedQueue<Long>();

    /**
     * Interval in seconds
     */
    private int seconds;

    /**
     * Maximum limit
     */
    private int max;

    public TimeWindow(int max, int seconds) {
        this.seconds = seconds;
        this.max = max;

        /**
         * Persistent thread to perform queue cleanup
         */
        new Thread(() -> {
            while (true) {
                try {
                    // Wait for (seconds - 1) before cleaning
                    Thread.sleep((seconds - 1) * 1000L);
                } catch (InterruptedException e) {
                    e.printStackTrace();
                }
                clean();
            }
        }).start();

    }

    public static void main(String[] args) throws Exception {

        final TimeWindow timeWindow = new TimeWindow(10, 1);

        // Test with 3 threads
        IntStream.range(0, 3).forEach((i) -> {
            new Thread(() -> {

                while (true) {

                    try {
                        Thread.sleep(new Random().nextInt(20) * 100);
                    } catch (InterruptedException e) {
                        e.printStackTrace();
                    }
                    timeWindow.take();
                }

            }).start();

        });

    }

    /**
     * Acquire token and record time
     */
    public void take() {

        long start = System.currentTimeMillis();
        try {

            int size = sizeOfValid();
            if (size > max) {
                System.err.println("Limit exceeded");

            }
            synchronized (queue) {
                if (sizeOfValid() > max) {
                    System.err.println("Limit exceeded");
                    System.err.println("Queue size: " + queue.size() + ", Max: " + max);
                }
                this.queue.offer(System.currentTimeMillis());
            }
            System.out.println("Queue size: " + queue.size() + ", Max: " + max);

        }

    }

    public int sizeOfValid() {
        Iterator<Long> it = queue.iterator();
        Long ms = System.currentTimeMillis() - seconds * 1000;
        int count = 0;
        while (it.hasNext()) {
            long t = it.next();
            if (t > ms) {
                // Within the current statistical time range
                count++;
            }
        }

        return count;
    }

    /**
     * Clean up expired timestamps
     */
    public void clean() {
        Long c = System.currentTimeMillis() - seconds * 1000;

        Long tl = null;
        while ((tl = queue.peek()) != null && tl < c) {
            System.out.println("Cleaning data");
            queue.poll();
        }
    }

}
```

### Leaky Bucket

#### Implementation

A bucket of fixed capacity is defined, with water flowing in and out. We cannot estimate the volume or speed of incoming water, but we can control the outflow rate.

```java
public class LeakBucket {
    /**
     * Time
     */
    private long time;
    /**
     * Total capacity
     */
    private Double total;
    /**
     * Outflow rate
     */
    private Double rate;
    /**
     * Current volume
     */
    private Double nowSize;

    public boolean limit() {
        long now = System.currentTimeMillis();
        nowSize = Math.max(0, (nowSize - (now - time) * rate));
        time = now;
        if ((nowSize + 1) < total) {
            nowSize++;
            return true;
        } else {
            return false;
        }

    }
}
```

### Token Bucket

#### Implementation

A bucket of fixed capacity is defined, and tokens are added at a fixed rate. When the bucket is full, no more tokens are added. Each incoming request removes a token from the bucket; if no tokens are available, the request is rejected.

```java
public class TokenBucket {
    /**
     * Time
     */
    private long time;
    /**
     * Total capacity
     */
    private Double total;
    /**
     * Token refill rate
     */
    private Double rate;
    /**
     * Current volume
     */
    private Double nowSize;

    public boolean limit() {
        long now = System.currentTimeMillis();
        nowSize = Math.min(total, nowSize + (now - time) * rate);
        time = now;
        if (nowSize < 1) {
            // No tokens in the bucket
            return false;
        } else {
            // Token exists
            nowSize -= 1;
            return true;
        }
    }

}
```

## Practical Application

### Spring Cloud Gateway

- Spring Cloud Gateway uses Redis for rate limiting by default. In practice, I typically just adjust the parameters rather than implementing the algorithms from scratch.

```xml
<dependency>
    <groupId>org.springframework.cloud</groupId>
    <artifactId>spring-cloud-starter-gateway</artifactId>
</dependency>
<dependency>
    <groupId>org.springframework.boot</groupId>
    <artifactId>spring-boot-starter-data-redis-reactive</artifactId>
</dependency>
```

```yaml
spring:
    cloud:
        gateway:
            routes:
                - id: requestratelimiter_route

                  uri: lb://pigx-upms
                  order: 10000
                  predicates:
                      - Path=/admin/**

                  filters:
                      - name: RequestRateLimiter

                        args:
                            redis-rate-limiter.replenishRate: 1 # Token refill rate
                            redis-rate-limiter.burstCapacity: 3 # Burst capacity per second
                            key-resolver: '#{@remoteAddrKeyResolver}' # SPEL expression to resolve the bean

                      - StripPrefix=1
```

```java
@Bean
KeyResolver remoteAddrKeyResolver() {
    return exchange -> Mono.just(exchange.getRequest().getRemoteAddress().getHostName());
}
```

### Sentinel

- Controls traffic for each URL via configuration.

```xml
<dependency>
    <groupId>com.alibaba.cloud</groupId>
    <artifactId>spring-cloud-starter-alibaba-sentinel</artifactId>
</dependency>
```

```yaml
spring:
    cloud:
        nacos:
            discovery:
                server-addr: localhost:8848
        sentinel:
            transport:
                dashboard: localhost:8080
                port: 8720
            datasource:
                ds:
                    nacos:
                        server-addr: localhost:8848
                        dataId: spring-cloud-sentinel-nacos
                        groupId: DEFAULT_GROUP
                        rule-type: flow
                        namespace: xxxxxxxx
```

- Configuration is edited in Nacos:

```json
[
    {
        "resource": "/hello",
        "limitApp": "default",
        "grade": 1,
        "count": 1,
        "strategy": 0,
        "controlBehavior": 0,
        "clusterMode": false
    }
]
```

- **resource**: Resource name, the target of the rate-limiting rule.
- **limitApp**: The calling source for flow control; `default` means no distinction between sources.
- **grade**: Threshold type (QPS or thread count). 0 for concurrency-based, 1 for QPS-based.
- **count**: Threshold value.
- **strategy**: Based on the resource itself, associated resources, or link entry.
- **controlBehavior**: Flow control effect (Direct rejection / Queuing / Slow start).
- **clusterMode**: Whether to use cluster mode.

### Summary

> Both Sentinel and Spring Cloud Gateway are excellent rate-limiting frameworks. However, in my current projects, I have not yet integrated [spring-cloud-alibaba](https://github.com/alibaba/spring-cloud-alibaba), so I prefer **Spring Cloud Gateway**. If the project is fully integrated with Nacos, using Sentinel provides a superior experience.