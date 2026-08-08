# Distributed Systems

## System Splitting

-   [Why perform system splitting? How to split systems? Can we avoid using Dubbo after splitting?](./why-dubbo.md)

## Distributed Service Framework (Dubbo)

-   [How does Dubbo work internally? Can services communicate if the registry fails?](./dubbo-operating-principle.md)
-   [Which serialization protocols does Dubbo support? Explain Hessian and Protobuf serialization.](./dubbo-serialization-protocol.md)
-   [What load balancing, cluster fault tolerance, and dynamic proxy strategies does Dubbo support?](./dubbo-load-balancing.md)
-   [What is the design philosophy behind Dubbo's SPI mechanism?](./dubbo-spi.md)
-   [How to implement service governance, degradation, retries, and timeout management in Dubbo?](./dubbo-service-management.md)
-   [How to design idempotency in distributed service interfaces (e.g., preventing duplicate billing)?](./distributed-system-idempotency.md)
-   [How to guarantee request ordering in distributed service interfaces?](./distributed-system-request-sequence.md)
-   [How would you design a lightweight RPC framework like Dubbo from scratch?](./dubbo-rpc-design.md)
-   [What does Partition Tolerance (P) mean in the CAP Theorem?](./distributed-system-cap.md)

## Distributed Locks

-   [What are common ZooKeeper application scenarios?](./zookeeper-application-scenarios.md)
-   [How to design distributed locks using Redis vs. ZooKeeper? Which one is more efficient?](./distributed-lock-redis-vs-zookeeper.md)

## Distributed Transactions

-   [How do you handle distributed transactions? (TCC, XA, Saga, Local Message Table)](./distributed-transaction.md)

## Distributed Sessions

-   [How to implement distributed sessions in clustered deployments?](./distributed-session.md)

