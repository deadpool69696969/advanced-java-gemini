# How to Guarantee Request Sequence in Distributed Systems?

## Interview Question

How do you guarantee the ordering/sequencing of requests across distributed service interfaces?

## Analysis

In distributed systems, requests may arrive out of order due to multi-node network latency, parallel thread execution, or load balancing algorithms. For example:
- **Expected Sequence**: `Create Order (v1) -> Modify Address (v2) -> Cancel Order (v3)`
- **Actual Out-of-Order Execution**: `Modify Address` or `Cancel Order` executes before `Create Order`, leading to state inconsistency.

---

## Solutions

### 1. Consistent Hashing Load Balancing

Use a domain routing key (e.g., `order_id`) so that all operations for the exact same entity are routed to the **same backend node**. In Dubbo/Spring Cloud Gateway, configure `ConsistentHash` load balancing.

### 2. In-Memory Sequential Queues

On the target node, map requests by entity ID to a worker thread backed by an in-memory Queue (e.g. `ArrayBlockingQueue`). Ensure single-threaded sequential execution for requests sharing the same key.

```
Client Requests (order_id=1001) 
  --> Load Balancer (Consistent Hash on order_id) 
  --> Server Node A 
  --> Worker Thread (Queue for order_id=1001)
```

### 3. Distributed Message Queue Partitioning (Kafka / RocketMQ)

Publish sequential messages using the same Sharding Key (`order_id`) to ensure they land on the same **MQ Partition/Queue**. Kafka and RocketMQ guarantee strict FIFO ordering within a single partition/queue.

### 4. Distributed Version Control / Optimistic Locking

Include a monotonically increasing `version` or `timestamp` in request payloads. In the database, check timestamp/version before updating:

```sql
UPDATE orders 
SET status = 'CANCELLED', version = 3 
WHERE id = 1001 AND version < 3;
```

If an older request arrives after a newer request has already updated the database, it will affect 0 rows and be safely discarded.

---

## Best Practice Recommendation

Avoid over-engineering with complex distributed locking or in-memory queues whenever possible. Prefer **Optimistic Locking with Versioning** or **Sequential Message Queues (Partition Key)**, or consolidate tightly coupled sequential steps into a single atomic operational interface.

