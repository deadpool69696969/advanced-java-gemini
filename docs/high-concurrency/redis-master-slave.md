# Redis Master-Replica Architecture

## Interview Question

How does Redis master-replica (primary-secondary) replication work?

## Deep Dive & Analysis

A single Redis node typically handles tens of thousands of QPS. To scale read operations horizontally, Redis uses a **Master-Replica Architecture**: writes are routed to the primary master, which asynchronously replicates mutations to read-only replicas.

![Redis-master-slave](./images/redis-master-slave.png)

### Core Replication Principles

1. **Replication Command (`PSYNC`)**: When a replica connects to a master, it issues a `PSYNC` command.
2. **Full Resynchronization**: If connecting for the first time, the master initiates a background snapshot (`bgsave`) generating an RDB file, while buffering incoming write commands. Once the RDB is transmitted and loaded into replica memory, buffered commands are streamed to catch up.
3. **Partial Resynchronization (Partial Re-sync)**: If a temporary network disconnect occurs, the replica reconnects and requests missing data using its `replica offset` from the master's in-memory circular backlog buffer (`repl-backlog-buffer`).

![Redis-master-slave-replication](./images/redis-master-slave-replication.png)

### Diskless Replication

Masters can stream RDB snapshots directly across sockets to replicas without writing to local disk by setting:

```bash
repl-diskless-sync yes
repl-diskless-sync-delay 5
```

### Replica Expiration Handling

Replicas do not independently expire keys; they wait for `DEL` commands generated and replicated by the master when keys expire or are evicted.
