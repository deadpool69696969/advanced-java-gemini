# Microservices Technology Stack

## Technology Stack

### Microservices Development

Purpose: Rapidly build service applications.

- Spring
- Spring MVC
- Spring Boot

[Spring](https://spring.io/) is an essential framework for Java developers. Spring Boot simplifies Spring configuration and is currently the industry standard development framework.

### Service Registration and Discovery

Purpose: Service discovery, service registration, and centralized management.

#### Eureka

- Eureka Server: Provides service registration. Nodes register with Eureka Server upon startup.
- Eureka Client: Simplifies interactions with Eureka Server.
- Spring Cloud Netflix: [GitHub](https://github.com/spring-cloud/spring-cloud-netflix), [Docs](https://cloud.spring.io/spring-cloud-netflix/reference/html/)

#### ZooKeeper

> ZooKeeper is a centralized service for maintaining configuration information, naming, providing distributed synchronization, and providing group services.

[ZooKeeper](https://github.com/apache/zookeeper) is a centralized service used for maintaining configuration, naming, distributed synchronization, and group services.

#### ZooKeeper vs Eureka Differences

ZooKeeper guarantees CP, while Eureka guarantees AP:

- **C**: Data Consistency
- **A**: Service Availability
- **P**: Partition Tolerance to network failures. These three properties cannot be simultaneously satisfied in any distributed system; at most two can be guaranteed concurrently.

### Microservices Configuration Management

Purpose: Centrally manage configuration information across one or multiple services.

#### [Disconf](https://github.com/knightliao/disconf)

Distributed Configuration Management Platform focusing on universal configuration management across distributed systems, providing unified ZooKeeper-based configuration management solutions.

#### [Spring Cloud Config](https://github.com/spring-cloud/spring-cloud-config)

#### [Apollo](https://github.com/ctripcorp/apollo)

Apollo is a distributed configuration management center developed by Ctrip's framework team. It centrally manages configurations for applications across different environments and clusters, supporting real-time configuration pushes and strict RBAC governance.

### Authentication & Authorization

Purpose: Enforce security policies and access rules so users can only access authorized resources.

#### [Spring Security](https://spring.io/projects/spring-security)

#### [Apache Shiro](http://shiro.apache.org/)

> Apache Shiro™ is a powerful and easy-to-use Java security framework that performs authentication, authorization, cryptography, and session management. With Shiro’s easy-to-understand API, you can quickly and easily secure any application – from the smallest mobile applications to the largest web and enterprise applications.

### Batch Processing

Purpose: Process large volumes of similar records or transactions in batches.

#### [Spring Batch](https://spring.io/projects/spring-batch)

### Scheduled Tasks

> Purpose: Execute scheduled jobs and background tasks.

#### [Quartz](http://www.quartz-scheduler.org/)

### Inter-Service Communication Protocols

> Protocols

#### REST

- Send RESTful HTTP/HTTPS requests for data exchange.

#### RPC

- Remote Procedure Call
- A protocol for requesting services from remote computer programs without needing to understand underlying network details. RPC does not depend on a specific transport protocol—TCP or UDP can be used.

#### [gRPC](https://www.grpc.io/)

> A high-performance, open-source universal RPC framework

An RPC framework provides a communication mechanism adhering to the server/client model. From the client's perspective, calling a server interface feels like calling a local function.

#### RMI

- Remote Method Invocation
- Pure Java invocation mechanism.

### Service Interface Invocation

> Purpose: Inter-service HTTP/RPC communication.

#### [Feign (HTTP)](https://github.com/OpenFeign/feign)

Spring Cloud Netflix microservices expose HTTP interfaces. While developers can use Apache HttpClient or Spring RestTemplate, Feign offers a declarative HTTP client abstraction that simplifies remote HTTP calls to feel like local method invocations.

### Circuit Breaking & Throttling

> Purpose: Protect services when request traffic exceeds capacity thresholds.

#### [Hystrix](https://github.com/Netflix/Hystrix)

> Hystrix is a latency and fault tolerance library designed to isolate points of access to remote systems, services and 3rd party libraries, stop cascading failure and enable resilience in complex distributed systems where failure is inevitable.

#### [Sentinel](https://github.com/alibaba/Sentinel)

> A lightweight powerful flow control component enabling reliability and monitoring for microservices.

### Service Load Balancing

> Purpose: Distribute request load and increase throughput.

#### [Ribbon](https://github.com/Netflix/ribbon)

> Spring Cloud Ribbon is an HTTP and TCP client-side load balancer based on Netflix Ribbon.

#### [Nginx](https://github.com/nginx/nginx)

Nginx (engine x) is a high-performance HTTP web server and reverse proxy, also providing IMAP/POP3/SMTP mail proxy capabilities.

#### Nginx vs Ribbon Differences

Nginx is a server-side load balancer, whereas Ribbon is a client-side load balancer. Nginx sits in front of web containers (like Tomcat), whereas Ribbon handles inter-service RPC calls within the service mesh.

### Message Queues

> Purpose: Decouple business logic and handle asynchronous data processing.

#### [Kafka](http://kafka.apache.org/)

#### [RabbitMQ](https://www.rabbitmq.com/)

#### [RocketMQ](http://rocketmq.apache.org/)

#### [ActiveMQ](http://activemq.apache.org/)

### Log Aggregation & Analytics (ELK)

> Purpose: Aggregate logs across microservices for centralized analysis, auditing, and user profiling.

#### [Elasticsearch](https://github.com/elastic/elasticsearch)

#### [Logstash](https://github.com/elastic/logstash)

#### [Kibana](https://github.com/elastic/kibana)

### API Gateway

> Purpose: Intercept and process incoming external requests before routing them to internal backend microservices.

#### [Zuul](https://github.com/Netflix/zuul)

> Zuul is a gateway service that provides dynamic routing, monitoring, resiliency, security, and more.

### Service Monitoring

> Purpose: Visualize system runtime status and resource usage (CPU, memory, QPS, request latency, error rates).

#### [Zabbix](https://github.com/jjmartres/Zabbix)

#### [Nagios](https://www.nagios.org/)

#### [Metrics](https://metrics.dropwizard.io)

### Distributed Tracing

> Purpose: Trace distributed request paths and map inter-service call graphs.

#### [Zipkin](https://github.com/openzipkin/zipkin)

#### [Brave](https://github.com/openzipkin/brave)

### Data Persistence

> Purpose: Persist application data.

#### Relational Databases

##### [MySQL](https://www.mysql.com/)

##### [Oracle](https://www.oracle.com/index.html)

##### [MsSQL](https://docs.microsoft.com/en-us/sql/?view=sql-server-ver15)

##### [PostgreSQL](https://www.postgresql.org/)

#### Non-Relational Databases (NoSQL)

##### [MongoDB](https://www.mongodb.com/)

##### [Elasticsearch](https://github.com/elastic/elasticsearch)

### Caching

> Purpose: High-speed in-memory data storage and caching.

#### [Redis](https://redis.io/)

### Database Sharding & Partitioning

> Purpose: Horizontal database partitioning and sharding solutions.

#### [ShardingSphere](http://shardingsphere.apache.org/)

#### [MyCat](http://www.mycat.io/)

### Service Deployment & DevOps

> Purpose: Automated continuous integration, containerization, and deployment.

#### [Docker](http://www.docker.com/)

#### [Jenkins](https://jenkins.io/)

#### [Kubernetes (K8s)](https://kubernetes.io/)

#### [Mesos](http://mesos.apache.org/)
