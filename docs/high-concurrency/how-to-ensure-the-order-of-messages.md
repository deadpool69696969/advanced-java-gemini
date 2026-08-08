# Ensuring Message Ordering in Message Queues

## Interview Question

How do you guarantee strict message ordering in a message queue?

## Interviewer Intent

Ensuring FIFO (First-In, First-Out) message sequence is a common production requirement (e.g., processing MySQL binlog change streams, order status state machines, or financial transaction logs).

## Scenarios Causing Out-of-Order Processing

Order disruption usually occurs due to concurrent consumers or partitioned queue distribution:

- **RabbitMQ**: A single queue consumed by multiple parallel consumer instances. If Consumer 2 finishes processing Message B before Consumer 1 completes Message A, updates arrive out of order.

![rabbitmq-order-01](./images/rabbitmq-order-01.png)

- **Kafka**: A topic partition maintains strict offset ordering. However, if a consumer process uses an internal multithreaded thread pool to process messages concurrently, execution order across threads becomes non-deterministic.

![kafka-order-01](./images/kafka-order-01.png)

## Solutions

### RabbitMQ Ordering

- Allocate separate queues for messages requiring strict relative ordering, routing each queue to a single consumer worker.

![rabbitmq-order-02](./images/rabbitmq-order-02.png)

- Alternatively, use a single queue and single consumer process that routes incoming messages into internal in-memory queues based on routing keys (e.g., `hash(order_id)`), ensuring a dedicated worker thread processes related messages sequentially.

### Kafka Ordering

- Assign messages requiring ordered processing a consistent partition key (e.g., `order_id`). Kafka guarantees that records with identical keys land in the same partition in sequential order.
- Within consumer processes, route messages from a partition into dedicated internal memory queues grouped by key, consumed sequentially by dedicated worker threads.

![kafka-order-02](./images/kafka-order-02.png)
