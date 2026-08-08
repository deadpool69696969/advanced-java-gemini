# Advantages and Disadvantages of Microservice Architecture

## Developing a Monolithic Application

Suppose you are preparing to build a taxi dispatching system to compete with Uber and Hailo. After the initial meetings and requirement analysis, you may manually start the new project or use a generator based on Rails, Spring Boot, Play, or Maven. Its hexagonal architecture is modular, as shown below:

![monolithic-application-architecture-diagram](./images/monolithic-application-architecture-diagram.png)

The core of the application is the business logic, implemented by modules that define services, domain objects, and events. Around this core are adapters that interact with the outside world. These adapters include database access components, message producers and consumers, and web modules that provide API or UI access support.

Although the logic is modular, it is ultimately packaged and deployed as a monolithic application. The exact format depends on the language and framework used. For example, many Java applications are packaged as WAR files and deployed on Tomcat or Jetty, while others are packaged as self-contained JAR files. Similarly, Rails and Node.js applications are packaged as hierarchical directories.

This style of application development is common because IDEs and other tools are good at developing a simple app. Such applications are also easy to debug: you simply run the application and perform end-to-end testing by connecting the UI through Selenium. Monolithic applications are also easy to deploy: you just copy the packaged application to the server and scale it by running multiple copies behind a load balancer. In the early days, these applications worked very well.

## Shortcomings of Monolithic Applications

Unfortunately, this simple approach has significant limitations. A simple application gradually grows over time. In each sprint, the development team faces new "stories" and writes a lot of new code. After a few years, that small and simple application becomes a huge monster. Here is an example: I recently discussed with a developer who was writing a tool to analyze dependencies between JAR files in an application with millions of lines of code. I am confident this is exactly the kind of monster many developers have created after years of work.

Once your application becomes a large and complex monster, the development team will suffer greatly. Agile development and deployment become difficult, and the main problem is that the application is so complex that no single developer can understand it. Therefore, fixing bugs and correctly adding new features become very difficult and time-consuming. In addition, team morale declines. If the code is hard to understand, it cannot be properly modified. Ultimately, it turns into a huge, incomprehensible swamp.

Monolithic applications also slow down development. The larger the application, the longer the startup time. For example, a recent survey showed that sometimes an application can take more than 12 minutes to start. I have also heard of some applications requiring 40 minutes to start. If developers need to restart the application frequently, most of their time is spent waiting, which severely impacts productivity.

In addition, complex and massive monolithic applications are not conducive to continuous development. Today, SaaS applications often change many times a day, which is very difficult for the monolithic model. Moreover, the impact of these changes is not well understood, so a lot of manual testing is required. This makes continuous deployment extremely difficult.

Monolithic applications also make scaling difficult when different modules compete for resources. For example, one module performs CPU-intensive logic and should be deployed on AWS EC2 Compute Optimized instances, while another memory-intensive database module is better suited to EC2 Memory-Optimized instances. However, because these modules are deployed together, a compromise must be made in hardware selection.

Another issue with monolithic applications is reliability. Because all modules run in one process, a bug in any module, such as a memory leak, can potentially crash the entire process. In addition, because all application instances are identical, this bug can affect the reliability of the entire application.

Finally, monolithic applications make it extremely difficult to adopt new architectures and languages. For example, imagine you have two million lines of code written in the XYZ framework. Switching to the ABC framework would be extremely expensive in both time and cost, even if ABC is better. Therefore, this becomes a barrier you cannot cross. You have to bow to the choice you made initially.

In summary: you start with a very successful business-critical application, and later it becomes a huge, incomprehensible monster. Because of outdated and inefficient technology, it becomes difficult to hire talented developers. The application cannot scale, reliability is poor, and in the end, agile development and deployment become impossible.

So what should we do?

## Microservice Architecture — Dealing with Complexity

Many companies, such as Amazon, eBay, and Netflix, have solved the above problems by adopting the microservice architecture pattern. The idea is not to build one huge monolithic application, but to decompose the application into small, interconnected microservices.

A microservice usually handles a specific function, such as order management, customer management, and so on. Each microservice is a miniature hexagonal application with its own business logic and adapters. Some microservices also publish APIs for other microservices and client applications. Other microservices provide a Web UI. At runtime, each instance may be a cloud VM or a Docker container.

For example, a possible decomposition of the system described earlier is as follows:

![deal-with-complex things-1](./images/deal-with-complex-things-1.png)

Each functional area of the application is implemented as a microservice. In addition, the Web application is split into a series of simple web applications (for example, one for passengers and one for taxi drivers). This makes deployment easier for different users, devices, and special application scenarios.

Each backend service exposes a REST API, and many services also consume APIs provided by other services. For example, driver management uses a notification service that informs drivers of potential demand. The UI service invokes other services to update the web page. All services communicate asynchronously through messaging. The internal mechanisms of microservices will be discussed in later articles in the series.

Some REST APIs are also exposed to the mobile applications used by passengers and drivers. These applications do not access backend services directly; instead, they pass through an API Gateway. The API Gateway is responsible for load balancing, caching, access control, API billing, monitoring, and similar tasks, and it can be implemented easily with NGINX. The API Gateway will be introduced in a later article.

![deal-with-complex-things-2](./images/deal-with-complex-things-2.png)

The microservice architecture pattern corresponds to the Y-axis of the Scale Cube shown in the diagram above. This is a three-dimensional scaling model described in the book The Art of Scalability. The other two scaling axes are the X-axis, which consists of multiple copies of the application running behind a load balancer, and the Z-axis, which routes requests to the appropriate service.

Applications can generally be represented by these three dimensions. The Y-axis represents decomposing the application into microservices. At runtime, the X-axis represents running multiple instances behind a load balancer to achieve throughput. Some applications also partition services using the Z-axis. The following diagram shows how the trip management service is deployed on Docker running on AWS EC2.

![deal-with-complex-things-3](./images/deal-with-complex-things-3.png)

At runtime, the trip management service consists of multiple service instances. Each service instance is a Docker container. To ensure high availability, these containers are typically distributed across multiple cloud VMs. In front of the service instances is a load balancer such as NGINX, which distributes requests across instances. The load balancer also handles other tasks, such as caching, authorization, and API statistics and monitoring.

This microservice architecture pattern has a profound impact on the relationship between applications and databases: unlike traditional architectures where multiple services share a single database, each microservice has its own database. This idea also influences enterprise data patterns. At the same time, this approach means multiple copies of data, but if you want to gain the benefits of microservices, a dedicated database per service is necessary because this architecture requires loose coupling. The following diagram shows the database architecture of the example application.

![deal-with-complex-things-4](./images/deal-with-complex-things-4.png)

Each service has its own database, and each service can use the database type best suited to it. This is also known as a polyglot persistence architecture. For example, driver management (finding which driver is closer to the passenger) must use a database that supports geospatial queries.

At first glance, the microservice architecture pattern looks a bit like SOA, since both are composed of multiple services. However, from another perspective, microservice architecture is a form of SOA that does not include Web services (WS-_) or ESB services. Microservice applications prefer simple lightweight protocols such as REST rather than WS-_, and they avoid ESB and ESB-like functionality within the microservice boundary. Microservice architecture also rejects SOA concepts such as canonical schemas.

## Benefits of Microservice Architecture

The microservice architecture pattern has many advantages. First, decomposing a huge monolithic application into multiple services resolves the complexity problem. Without changing functionality, the application is split into manageable branches or services. Each service has a clear boundary defined by an RPC- or message-driven API. The microservice architecture provides a modular solution for capabilities that are difficult to implement with monolithic code, making each service easier to develop, understand, and maintain.

Second, this architecture allows each service to have its own dedicated development team. Developers can freely choose the technologies for developing API services. Of course, many companies try to avoid chaos by offering only a limited set of technology choices. Still, this freedom means developers are no longer forced to use obsolete technologies chosen at the beginning of a project; they can choose current technologies. In fact, because services are relatively simple, even rewriting old code using modern technology is not too difficult.

Third, the microservice architecture pattern enables independent deployment of each microservice. Developers no longer need to coordinate the impact of deploying other services on their own service. This change can speed up deployment. UI teams can adopt A/B testing and quickly deploy changes. The microservice architecture makes continuous deployment possible.

Finally, the microservice architecture allows each service to scale independently. You can deploy the size required for each service based on its scale. You can even use hardware better suited to each service’s resource needs. For example, you can deploy CPU-intensive services on EC2 Compute Optimized instances and memory-heavy database services on EC2 Memory-Optimized instances.

## Drawbacks of Microservice Architecture

Fred Brooks wrote decades ago, "there are no silver bullets." Like any other technology, microservice architecture has drawbacks. One of them is closely related to its name: the term "microservice" emphasizes service size, and in reality some developers advocate creating somewhat larger services in the range of 10–100 LOC. Although small services are more convenient to adopt, do not forget that this is simply a means to an end rather than the end itself. The purpose of microservices is to split the application effectively and enable agile development and deployment.

Another major drawback is that microservice applications are distributed systems, which introduces inherent complexity. Developers need to choose and implement inter-process communication mechanisms between RPC and message passing. In some cases, they must write code to handle partial failures such as slow or unavailable message delivery. While this is not particularly difficult, it is more complex than the language-level method or process calls used in monolithic applications.

Another challenge with microservices comes from the partitioned database architecture. In business transactions, it is common to update multiple business entities together. This is easy in a monolithic application because there is only one database. In a microservice application, however, different services may use different databases, and updates need to be coordinated across them. Using distributed transactions is not always a good choice—not only because of CAP theory, but also because highly scalable NoSQL databases and message brokers do not support this requirement well. In the end, you have to use an eventually consistent approach, which places greater demands and challenges on developers.

Testing an application built on microservices is also a complex task. For example, with a popular Spring Boot architecture, testing the REST API of a monolithic web application is straightforward. In contrast, testing the same service often requires starting all related services (at least their stubs). Once again, the complexity introduced by microservices should not be underestimated.

Another challenge is that changes in a microservice architecture application can affect multiple services. For example, suppose you are making a change involving services A, B, and C, where A depends on B and B depends on C. In a monolithic application, you only need to modify the relevant modules, integrate the change, and deploy. By contrast, in a microservice architecture, you must consider the impact of the change on different services. For example, you may need to update service C, then B, and finally A. Fortunately, many changes only affect a single service, and multi-service coordination is relatively rare.

Deploying a microservice application is also complex. A distributed application is more than just deploying server instances behind a load balancer. Each application instance requires configuration of infrastructure such as databases and message brokers. In comparison, a microservice application typically consists of a large number of services. According to Adrian Cockcroft, Hailo has around 160 different services, and Netflix has approximately 600 services. Each service may have multiple instances. This creates many components that must be configured, deployed, scaled, and monitored. In addition, you need a service discovery mechanism (discussed in later articles) to find the addresses (including server addresses and ports) of the services with which it communicates. Traditional solutions are not sufficient for such complexity. As a result, successfully deploying a microservice application requires developers to have strong control over deployment methods and a high degree of automation.

One automation approach is to use a PaaS service such as Cloud Foundry. PaaS provides developers with a simple way to deploy and manage microservices by packaging and solving many of these problems. At the same time, system and network experts can use best practices and policies to simplify these issues. Another way to automate microservice deployment is to build your own basic PaaS system. A typical starting point is to use a clustered solution such as Docker with Mesos or Kubernetes. In later articles in the series, we will look at how software-based deployment methods such as NGINX can easily provide caching, access control, API statistics, and monitoring at the microservice layer.

## Summary

Building complex applications is truly difficult. Monolithic architecture is more suitable for lightweight, simple applications. If you use it for complex applications, it can be quite problematic. The microservice architecture pattern can be used to build complex applications, but it also has its own drawbacks and challenges.
