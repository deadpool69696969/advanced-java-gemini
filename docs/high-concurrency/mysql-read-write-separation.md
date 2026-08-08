# Implementing Database Read-Write Separation

## Interview Question

Have you implemented MySQL read-write separation? How is it implemented? What is the mechanism behind MySQL master-replica replication, and how do you handle replication lag?

## Interviewer Intent

Most web applications experience significantly higher read volumes than write volumes. Implementing a primary master database for writes alongside multiple read replicas distributes query load and increases total system read throughput.

## Deep Dive & Analysis

### MySQL Master-Replica Replication Mechanism

1. **Binlog Logging**: The master server logs all database mutations (INSERT, UPDATE, DELETE) to its binary log (`binlog`).
2. **I/O Thread**: The replica server connects to the master and runs an I/O Thread to pull binary log events into its local **Relay Log**.
3. **SQL Thread**: A dedicated SQL Thread on the replica reads and executes events from the relay log sequentially to update replica database state.

![mysql-master-slave](./images/mysql-master-slave.svg)

### Replication Lag & Solutions

Because log execution on replicas is traditionally sequential, heavy write workloads on the master can cause replica state to fall behind by tens or hundreds of milliseconds (**Replication Lag**).

#### Mitigating Replication Lag

- **Database Sharding**: Partitioning a monolithic master into multiple sharded masters reduces write traffic per master, keeping replication lag negligible.
- **Parallel Replication**: Enabling multi-threaded parallel execution on replicas (MTS / Multi-Threaded Slave) accelerates relay log replay.
- **Direct Master Read Routing**: Critical read operations that immediately follow writes (e.g., reading order status right after payment insertion) can be routed directly to the master database.

Check replication status via:

```sql
SHOW SLAVE STATUS;
```

Monitor `Seconds_Behind_Master` to quantify current replication lag in seconds.
