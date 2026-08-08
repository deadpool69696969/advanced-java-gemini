# Preventing Duplicate Message Consumption (Idempotency)

## Interview Question

How do you prevent duplicate message consumption in a message queue? How do you guarantee idempotency in message processing?

## Interviewer Intent

In distributed systems, at-least-once message delivery guarantees mean duplicate messages are inevitable. Interviewers evaluate whether your architecture design accounts for idempotency to protect database integrity when duplicate messages arrive.

## Deep Dive & Analysis

### Why Duplicate Messages Occur

Message queues (Kafka, RabbitMQ, RocketMQ) can deliver duplicate messages due to network retries or uncommitted consumer offsets during process restarts.

For example, in Kafka:
Each partition message receives a monotonically increasing offset sequence number. Consumers process records and periodically commit their processed offset to Kafka (stored in the internal `__consumer_offsets` topic).

If a consumer process terminates abruptly after processing records but before committing offset metadata, the rebalanced consumer will re-read uncommitted records upon restart, leading to duplicate execution unless idempotency is handled.

![mq-10](./images/mq-10.png)

### Achieving Idempotency in Consumer Logic

Idempotency guarantees that executing an operation multiple times produces the exact same side-effect as executing it once.

Common idempotency patterns:

1. **Database Mutex / Unique Constraint**:
   - Leverage database primary keys or unique index constraints (e.g., `UNIQUE KEY (order_id)`). Duplicate inserts will fail gracefully via unique constraint errors without corrupting state.

2. **In-Memory De-duplication (Redis Sets/Keys)**:
   - Assign every message a globally unique ID (e.g., `message_id` or `order_id`).
   - Before processing, check Redis (`SETNX` or `EXISTS`). If already processed, discard the duplicate; otherwise, process and set the Redis key.

3. **State Machine Idempotency**:
   - For state transitions (e.g., `Order Status: PAID -> SHIPPED`), execute conditional updates (`UPDATE orders SET status = 'SHIPPED' WHERE id = 100 AND status = 'PAID'`).

![mq-11](./images/mq-11.png)
