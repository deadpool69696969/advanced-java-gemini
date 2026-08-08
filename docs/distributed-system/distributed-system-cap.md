# CAP Theorem in Distributed Systems

## What Does Partition Tolerance (P) Mean in CAP?

In distributed computing, the **CAP theorem** (also known as Brewer's theorem) states that it is impossible for a distributed data store to simultaneously provide more than two out of the following three guarantees:

- **Consistency (C)**: Every read receives the most recent write or an error (linearizable consistency).
- **Availability (A)**: Every non-failing node returns a non-error response for every request (without guarantee that it contains the most recent write).
- **Partition Tolerance (P)**: The system continues to operate despite an arbitrary number of messages being dropped or delayed by the network between nodes.

---

## Understanding Partition Tolerance (P)

In real-world networks, network partitions (packet drop, router failures, high latency) are **unavoidable**. Thus, when a partition occurs, a system must choose between:
- **CP (Consistency + Partition Tolerance)**: Cancel the operation and refuse requests to ensure consistency, sacrificing Availability.
- **AP (Availability + Partition Tolerance)**: Proceed with the operation, yielding inconsistent data across sides of the partition, sacrificing Consistency.

> **Note**: A theoretical "CA" system can only exist if network partitions never occur. Since real physical networks inevitably experience packet drops and latency, **Partition Tolerance (P) cannot be discarded in distributed systems**.

---

## Comparison of Registry / Coordination Frameworks

| Framework | CAP Classification | Primary Characteristics |
| :--- | :--- | :--- |
| **Eureka** | **AP** | Peer-to-peer architecture. Focuses on high availability and eventual consistency. Client-side local caching allows resilience if registry is offline. |
| **ZooKeeper** | **CP** | Uses Zab (Paxos variant) consensus. Requires strict majority quorum ($> N/2$) for leader election. During leader re-election, writes/reads pause to enforce strong consistency. |
| **Consul** | **CP** | Uses Raft consensus algorithm. Registrations require majority quorum acknowledgement before confirming. Prioritizes strong consistency over availability during network partitions. |

