# Distributed Transaction Principles and Solutions

## Interview Question

How do you approach and solve distributed transaction problems in microservices architectures?

## Analysis

In a distributed microservices environment, a single user request often spans multiple services, each operating on its own dedicated database. Maintaining ACID properties across heterogeneous, distributed data stores requires specialized distributed transaction patterns.

---

## Common Distributed Transaction Patterns

### 1. 2PC / XA Protocol (Two-Phase Commit)

![2PC / XA Protocol](./images/distributed-transaction-XA.svg)

XA involves a centralized **Transaction Coordinator** managing multiple **Resource Managers** (databases):
- **Prepare Phase**: Coordinator queries all databases if they are ready to commit.
- **Commit/Rollback Phase**: If all respond positively, Coordinator issues `COMMIT`; otherwise, issues `ROLLBACK`.

- **Pros**: Strong consistency, transparent to application code via JTA/Spring.
- **Cons**: High latency due to persistent database locking during 2PC, vulnerable to single-point-of-failure at Coordinator, poor scalability.
- **Suitability**: Monoliths querying multiple databases within a single network segment. Discouraged in microservices.

---

### 2. TCC Pattern (Try-Confirm-Cancel)

![TCC Pattern](./images/distributed-transaction-TCC.svg)

Application-level 2-phase protocol:
- **Try**: Validate requirements and reserve/lock necessary resources.
- **Confirm**: Execute core business logic using reserved resources.
- **Cancel**: Roll back reserved resources if any service fails during Try.

- **Pros**: Strong consistency, high throughput without long DB locks.
- **Cons**: High development complexity—every service must implement Try, Confirm, and Cancel logic explicitly with strict idempotency.
- **Suitability**: Financial payment/settlement workflows requiring strict consistency.

---

### 3. Saga Pattern (Compensating Transactions)

Sequence of local transactions $T_1, T_2, \dots, T_n$. Each local transaction $T_i$ has a corresponding compensating transaction $C_i$:
- If $T_k$ fails, Saga executes compensating transactions $C_{k-1}, \dots, C_1$ in reverse order to undo effects.

- **Pros**: High throughput (no locks held across local transactions), fits long workflows spanning multiple external partners.
- **Cons**: No isolation between transactions; intermediate uncommitted states may be read.
- **Suitability**: Long-running cross-department business workflows or external service integrations.

---

### 4. Local Message Table

![Local Message Table Pattern](./images/distributed-transaction-local-message-table.svg)

- Service A writes business data AND a transaction record into its local DB within a single local database transaction.
- Background worker scans A's message table and publishes messages to Message Queue (MQ).
- Service B consumes MQ message, executes its local transaction, and writes to its local idempotency message table.
- Service B sends ACK back to A upon success to mark A's message as processed.

- **Pros**: Solves MQ message loss via DB persistence.
- **Cons**: Couples business database with message tables; disk IO overhead under high concurrency.

---

### 5. Reliable Message Final Consistency (Transactional MQ)

Uses transactional message queues (e.g., Apache RocketMQ):
1. Service A sends a `Half-Message` (prepared message) to MQ.
2. Service A executes its local transaction.
3. If local transaction succeeds, A sends `Commit` to MQ (making message visible to consumers). If local transaction fails, A sends `Rollback`.
4. If MQ receives no confirmation after a timeout, MQ queries Service A's local transaction status via a check callback (`TransactionListener`).
5. Service B receives confirmed message and executes its local transaction. (Retries until success or alerts for manual reconciliation).

- **Pros**: Decoupled, eventual consistency, high performance.
- **Cons**: Non-instantaneous consistency (eventual consistency window).
- **Suitability**: Standard e-commerce workflows (e.g., Order creation triggering inventory deduction or notification delivery).

---

### 6. Maximum Effort Notification

Service A publishes message to MQ. A dedicated Notification Service consumes MQ, persists state, and calls Service B's HTTP API with backoff retry policy (e.g., retry 5 times with exponential backoff). If all retries fail, manual reconciliation is triggered.

---

## Summary Matrix

| Pattern | Consistency Level | Performance | Complexity | Recommended Use Case |
| :--- | :--- | :--- | :--- | :--- |
| **XA / 2PC** | Strong | Low | Low | Legacy cross-DB monoliths |
| **TCC** | Strong | High | High | Core financial/payment services |
| **Saga** | Eventual | High | Medium | Long-running workflows / 3rd-party APIs |
| **Transactional MQ** | Eventual | Very High | Medium | E-commerce core (Orders, Inventory) |
| **Max Effort Notification** | Best Effort | High | Low | Non-critical asynchronous alerts |

