# Ensuring High Availability in Message Queues

## Interview Question

How do you guarantee high availability for message queues like RabbitMQ and Apache Kafka?

## Deep Dive & Analysis

### 1. RabbitMQ High Availability

#### Quorum Queues (Recommended, Raft-Based)

RabbitMQ 3.8+ introduced Quorum Queues using the Raft consensus algorithm for distributed consensus and automatic failover, replacing legacy mirrored queues.

- **Data Safety**: Writes require consensus from a majority quorum of nodes before returning acknowledgment.
- **Auto-Failover**: Automatic leader election if a queue leader node fails.

```bash
rabbitmqctl set_policy ha-quorum "^quorum\." '{"ha-mode":"quorum"}'
```

![mq-8](./images/mq-8.png)

### 2. Apache Kafka High Availability

Kafka provides native distributed partitioning and replication:

- **Topic Partitions & Replicas**: Topics are divided into partitions distributed across broker nodes. Each partition maintains multiple replicas (e.g., `replication-factor = 3`).
- **Leader & Followers**: For every partition, one replica acts as the **Leader** for all read/write traffic. **Follower** replicas fetch log entries asynchronously to stay in sync.
- **In-Sync Replicas (ISR)**: The set of replicas currently caught up with the partition leader. If a broker hosting a leader node fails, Kafka's controller node automatically elects a new leader from the ISR pool.

![kafka-after](./images/kafka-after.png)
