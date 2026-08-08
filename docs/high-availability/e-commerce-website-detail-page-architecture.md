# System Architecture of Product Detail Pages for E-commerce Websites

## System Architecture for Small E-commerce Websites

Small e-commerce websites typically adopt the concept of **full page staticization**. All product information is stored in the database. A page staticization system populates data into static templates to generate static HTML pages, which are then pushed to Nginx servers. When users browse the website, the system retrieves a pre-staticized HTML page and returns it directly, involving no business logic processing.

![e-commerce-website-detail-page-architecture-1](./images/e-commerce-website-detail-page-architecture-1.png)

Below is a simple demo of a page template.

```html
<html>
    <body>
        Product Name: #{productName}<br />
        Product Price: #{productPrice}<br />
        Product Description: #{productDesc}
    </body>
</html>
```

The **advantage** of this approach is that every time a user visits a page, there is no need for database interaction or code execution. Returning an HTML page directly results in extremely high speed and performance.

For small websites with a limited number of pages, this is practical and simple. In Java, tools like Velocity, FreeMarker, or Thymeleaf can be used alongside a CMS (Content Management System). When templates change, full rendering can be re-triggered manually via a button or automatically by the system.

The **disadvantage** is that it only suits small-scale websites, such as those with dozens to tens of thousands of pages. For large e-commerce platforms with hundreds of millions of pages, it is impractical to perform full staticization for every template modification. If rendering takes several days each time, the entire website would become obsolete.

## System Architecture for Large E-commerce Websites

In the system design for large-scale e-commerce product detail pages, when product data changes, a change message is pushed into an **MQ (Message Queue)**. When the **Cache Service** consumes this message and detects the change, it calls the data service API to fetch the updated data and pushes the aggregated data to Redis. Nginx local cache has a specific TTL (Time To Live), such as 10 minutes. Once the data expires, Nginx fetches the latest cached data from Redis and caches it locally.

When a user browses a page, Nginx dynamically renders the local data into a local HTML template and returns it to the user.

![e-commerce-website-detail-page-architecture-2](./images/e-commerce-website-detail-page-architecture-2.svg)

While not as fast as returning a raw HTML page, it is still very quick because the data is cached locally; the only overhead is the performance cost of dynamic rendering. If the HTML template changes, there is no need to re-staticize all pages or send network requests. Data is simply rendered into the latest HTML template and served, eliminating network request overhead.

Under this architecture, we must **ensure high availability**.

If traffic is high, Nginx local cache expires, and the Redis cache is cleared by the LRU algorithm, a large volume of requests will hit the Cache Service to call the Product Service. If the Product Service API fails or experiences latency, all threads in the Cache Service might be exhausted by these calls. Each thread calling the Product Service will be blocked for a long time, causing subsequent requests to pile up. Consequently, the Cache Service won't have enough threads to call other services, leading to a failure in displaying a massive number of product detail pages.

This is a classic case of **resource exhaustion** in the Cache Service caused by a failure in a downstream Product Service API.