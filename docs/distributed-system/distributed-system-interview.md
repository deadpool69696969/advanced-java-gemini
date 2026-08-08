# Distributed System Interview Question Map

A distributed business system breaks down a traditional single-instance monolithic Java application into **multiple independent microservices** running on distinct servers and communicating via Remote Procedure Calls (RPC) or HTTP APIs.

For example, a monolithic OA platform containing Authorization, Employee Management, Leave Approval, and Financial Settlement modules can be refactored into four independent microservices across four separate nodes, coordinating to fulfill end-to-end user requests.

![simple-distributed-system-oa](./images/simple-distributed-system-oa.png)

---

## Core Topics & Interview Roadmap

### 1. System Splitting & Microservice Architecture
- Why do systems need to be split into microservices? How do you split a monolith?
- Can you build microservices without Dubbo (e.g., Spring Cloud, gRPC)?
- What are the differences between Dubbo, gRPC, and Thrift?

### 2. Distributed RPC Frameworks (Dubbo / gRPC)
- How does Dubbo work internally? Can services communicate if the registry goes down?
- What serialization protocols are supported (Hessian, Protobuf, JSON)? Why is Protobuf so efficient?
- What load balancing, fault tolerance, and dynamic proxy strategies exist in Dubbo?
- What is Dubbo's Java Extension Mechanism (SPI)?
- How do you implement service governance, degradation, retries, and timeout handling?
- How to design interface idempotency (e.g., preventing duplicate payment charges)?
- How to guarantee request ordering in distributed systems?
- How would you design a lightweight RPC framework like Dubbo from scratch?

### 3. Distributed Locks
- How to design distributed locks using Redis (Redlock) vs. ZooKeeper (Ephemeral Nodes)?
- Which lock mechanism is more performant, and which is more fault-tolerant?

### 4. Distributed Transactions
- What distributed transaction patterns exist (XA 2PC, TCC, Saga, Transactional MQ, Local Message Table)?
- How do you handle network partitions in TCC or XA?

### 5. Distributed Session Management
- How do you maintain session state across clustered app nodes (Spring Session + Redis, JWT Tokens)?

