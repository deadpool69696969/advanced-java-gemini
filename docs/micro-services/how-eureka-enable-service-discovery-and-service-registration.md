# Key Invocation Processes in the Eureka Service Discovery Component

## Introduction

The currently popular microservices architecture is transforming how we build applications, shifting from monolithic services to increasingly smaller, independently deployable services (known as **microservices**) that collectively form our applications. When performing business operations, inter-service communication is inevitable. If Service A needs to access Service B deployed on another server, the prerequisite is that Service A must know the IP address and port of the machine where Service B resides. The simplest approach is for Service A to maintain a configuration file for Service B (containing the IP address, port, etc.). However, this approach has several obvious drawbacks: as the number of services increases, maintaining configuration files becomes difficult; it lacks flexibility—if Service B changes its IP or port, Service A must also update its corresponding configuration; and it is inconvenient for dynamic scaling (adding or removing instances).

A better solution is **Service Discovery**. It abstracts a registry: when a new service goes online, it registers its own IP and port with the registry. The registry performs periodic heartbeat checks on registered services and removes them if they are found to be in an abnormal state. Service A only needs to fetch Service B's information from the registry. Even if Service B's IP or port changes, Service A does not need to make any modifications, which decouples the services to a certain extent. There are many open-source implementations of service discovery in the industry, such as Apache's [zookeeper](https://github.com/apache/zookeeper), Netflix's [eureka](https://github.com/Netflix/eureka), HashiCorp's [consul](https://github.com/hashicorp/consul), and CoreOS's [etcd](https://github.com/etcd-io/etcd).

## What is Eureka?

The definition of `Eureka` on [GitHub](https://github.com/Netflix/eureka) is:

> Eureka is a REST (Representational State Transfer) based service that is primarily used in the AWS cloud for locating services for the purpose of load balancing and failover of middle-tier servers.

At Netflix, Eureka is used for the following purposes apart from playing a critical part in mid-tier load balancing.

`Eureka` is open-sourced by [Netflix](https://www.netflix.com). It is designed using a Client/Server model, based on the HTTP protocol and RESTful APIs. It provides comprehensive service registration and discovery and integrates seamlessly with `Spring Cloud`. The Server side acts as a service registry, primarily providing service registration and discovery functions for the Client side, maintaining the Client's service registration information, and periodically performing heartbeat checks to remove unavailable services. The Client side can obtain registration information for its dependent services from the Server side, thereby completing inter-service calls. Unfortunately, as noted on its official [GitHub wiki](https://github.com/Netflix/eureka/wiki), version 2.0 is no longer open-sourced. However, this does not hinder our in-depth understanding, as service registration and discovery are relatively fundamental and universal concepts, and the underlying logic of other open-source frameworks is similar.

## Service Registry (Eureka Server)

By adding the `Eureka Server` dependency to our project and annotating the startup class with `@EnableEurekaServer`, we can turn it into a registry. After starting the service, the page appears as follows:

![eureka-server-homepage.png](./images/eureka-server-homepage.png)

We continue by adding two modules, `service-provider` and `service-consumer`, and annotating their startup classes with `@EnableEurekaClient`, specifying the registry address as the `Eureka Server` we just started. Accessing the page again shows that both services have been registered.

![eureka-instance-registered-currently.png](./images/eureka-instance-registered-currently.png)

As you can see, using `Eureka` is very simple; it only requires a few annotations and configurations to implement service registration and discovery. Next, let's look at how these functions are implemented.

### Service Registration (Register)

The registry provides a service registration interface for new services to call upon startup, or for updating the status of a service when a heartbeat check detects an abnormality. Service registration involves sending a `POST` request containing the current instance information to the `addInstance` method of the `ApplicationResource` class.

![eureka-server-applicationresource-addinstance.png](./images/eureka-server-applicationresource-addinstance.png)

As shown, the method calls the `register` method of the `PeerAwareInstanceRegistryImpl` class. This method is divided into two main steps:

1. Call the `register` method of the parent class `AbstractInstanceRegistry` to register the current service to the registry.
2. Call the `replicateToPeers` method to asynchronously synchronize the service registration information to other `Eureka Server` nodes.

Service registration information is stored in a nested `map` with the following structure:

![eureka-server-registry-structure.png](./images/eureka-server-registry-structure.png)

The `key` of the first-level `map` is the application name (corresponding to `SERVICE-PROVIDER` in the demo), and the `key` of the second-level `map` is the instance name (corresponding to `mghio-mbp:service-provider:9999` in the demo). An application can have multiple instances. The main invocation process is shown in the figure below:

![eureka-server-register-sequence-chart.png](./images/eureka-server-register-sequence-chart.png)

### Service Renewal (Renew)

Service renewal is periodically called by the service provider (e.g., `service-provider` in the demo). Similar to a heartbeat, it is used to inform the `Eureka Server` of its status to prevent the `Eureka Server` from considering the service invalid and removing it. Service renewal involves sending a `PUT` request containing the current instance information to the `renewLease` method of the `InstanceResource` class.

![eureka-server-instanceresource-renew.png](./images/eureka-server-instanceresource-renew.png)

Entering the `renew` method of `PeerAwareInstanceRegistryImpl`, we can see that the service renewal steps are generally consistent with service registration: first, update the status of the current `Eureka Server` node, and after a successful renewal, asynchronously synchronize the status to other `Eureka Server` nodes. The main invocation process is shown in the figure below:

![eureka-server-renew-sequence-chart.png](./images/eureka-server-renew-sequence-chart.png)

### Service Cancellation (Cancel)

When a service provider (e.g., `service-provider` in the demo) stops, it sends a request to inform the `Eureka Server` to perform a service cancellation, preventing service consumers from calling non-existent services. Service cancellation involves sending a `DELETE` request containing the current instance information to the `cancelLease` method of the `InstanceResource` class.

![eureka-server-instanceresource-cancellease.png](./images/eureka-server-instanceresource-cancellease.png)

Entering the `cancel` method of `PeerAwareInstanceRegistryImpl`, we can see that the steps are generally consistent with service registration: first, remove the service from the current `Eureka Server` node, and after successful cancellation, asynchronously synchronize the status to other `Eureka Server` nodes. The main invocation process is shown in the figure below:

![eureka-server-cancellease-sequence-chart.png](./images/eureka-server-cancellease-sequence-chart.png)

### Service Eviction (Eviction)

Service eviction is performed by a daemon thread `evictionTimer` started by the `Eureka Server` upon initialization. It periodically (default is 60 seconds) checks for services that have not performed a `Renew` within a certain period. The default expiration time is 90 seconds, meaning if a registered service does not perform a `Renew` with the `Eureka Server` within 90 seconds, it will be evicted from the registry. The expiration time can be modified via the `eureka.instance.leaseExpirationDurationInSeconds` configuration, and the periodic check interval can be modified via `eureka.server.evictionIntervalTimerInMs`. The main invocation process is shown in the figure below:

![eureka-server-evict-sequence-chart.png](./images/eureka-server-evict-sequence-chart.png)

## Service Provider (Service Provider)

For a service provider (e.g., the `service-provider` service in the demo), there are three main types of operations: `Service Registration (Register)`, `Service Renewal (Renew)`, and `Service Cancellation (Cancel)`. Let's look at how these three operations are implemented.

### Service Registration (Register)

For a service to provide external functionality, it must first register its information with the `Eureka Server`. The prerequisite for this step is to set `eureka.client.register-with-eureka=true` (the default value is `true`). The registry itself does not need to register with itself; you can set this to `false`. This call is relatively simple. The main invocation process is shown in the figure below:

![eureka-service-provider-register-sequence-chart.png](./images/eureka-server-register-sequence-chart.png)

### Service Renewal (Renew)

Service renewal is initiated periodically (default is 30 seconds) by the service provider as a heartbeat to inform the `Eureka Server` that it is alive and healthy. This can be modified via the `eureka.instance.lease-renewal-interval-in-seconds` configuration. Of course, the prerequisite for service renewal is that `eureka.client.register-with-eureka=true` is configured to register the service with the registry. The main invocation process is shown in the figure below:

![eureka-service-provider-renew-sequence-chart.png](./images/eureka-service-provider-renew-sequence-chart.png)

### Service Cancellation (Cancel)

When a service provider stops, it must send a `DELETE` request to inform the `Eureka Server` that it has gone offline, allowing the registry to remove it and prevent service consumers from obtaining an unavailable service. This process is simple: the `shutdown` method of the `DiscoveryClient` class is annotated with `@PreDestroy`, which automatically triggers the service cancellation logic when the service stops. The main invocation process is shown in the figure below:

![eureka-service-provider-cancel-sequence-chart.png](./images/eureka-service-provider-cancel-sequence-chart.png)

## Service Consumer (Service Consumer)

If a service consumer does not need to be called by other services, it only involves two operations: `Fetching the Service List (Fetch)` and `Updating the Service List (Update)` from the registry. If it also needs to register with the registry to provide services, the remaining processes are identical to those of the service provider mentioned above, so they will not be repeated here. Let's look at how these two operations are implemented.

### Fetching the Service List (Fetch)

After the service consumer starts, it must first fetch the available service list from the `Eureka Server` and cache it locally. This fetch operation is executed when the `DiscoveryClient` class is instantiated after the service starts.

![eureka-service-consumer-fetchregistry.png](./images/eureka-service-consumer-fetchregistry.png)

As shown, the prerequisite for this fetch operation is that `eureka.client.fetch-registry=true` is configured (the default value is `true`). The main invocation process is shown in the figure below:

![eureka-service-consumer-fetch-sequence-chart.png](./images/eureka-service-consumer-fetch-sequence-chart.png)

### Updating the Service List (Update)

As seen in the `Fetching the Service List (Fetch)` process, the service list is cached locally. Therefore, it is necessary to periodically fetch the latest configuration from the `Eureka Server` and update the local cache. The update interval can be modified via the `eureka.client.registry-fetch-interval-seconds` configuration (default is 30 seconds). The prerequisite for this update is that `eureka.client.register-with-eureka=true` is configured (the default value is `true`). The main invocation process is shown in the figure below:

![eureka-service-consumer-update-sequence-chart.png](./images/eureka-service-consumer-update-sequence-chart.png)

## Summary

In our work, we use the `Spring Cloud` technology stack, which provides a very mature set of open-source code to integrate `Eureka`, making it very convenient to use. Previously, I would simply add annotations and modify a few configuration properties without delving into the source code implementation. This article has detailed the processes and implementation methods of service registration and discovery, providing a deeper understanding of the `Eureka` service discovery component.

---

References

[Netflix Eureka](https://github.com/Netflix/eureka)

[Service Discovery in a Microservices Architecture](https://www.nginx.com/blog/service-discovery-in-a-microservices-architecture)