# How to Design Idempotency for Distributed Service Interfaces?

## Interview Question

How do you design interface idempotency in distributed systems (e.g., preventing duplicate payment charges)?

## Analysis

In a distributed environment, duplicate network retries (e.g., due to RPC timeouts, user double-clicks, or message queue re-deliveries) are common. An **idempotent interface** guarantees that calling the same endpoint multiple times with identical parameters yields the exact same state side effect as calling it once.

---

## Practical Idempotency Design Strategies

### 1. Unique Token / Request ID (Pre-token Mechanism)

1. Client requests a globally unique token (UUID/Snowflake ID) from the server before executing a critical write operation (e.g., payment submission).
2. Server stores the token in Redis with a TTL.
3. Client attaches this token in the header/body during request submission.
4. Server uses atomic `DEL token` in Redis. If successful (token existed and was deleted), proceed with execution; if return is 0 (token missing), reject as duplicate submission.

### 2. Database Unique Constraint (`UNIQUE KEY`)

- For financial transactions or order creation, insert a record into a dedicated `payment_flow` table where `order_id` is defined as a `UNIQUE KEY`.
- If duplicate requests arrive concurrently, the second insert fails with a database primary key / unique constraint violation error (`DuplicateKeyException`), preventing duplicate execution.

### 3. Optimistic Locking (Version Column)

For update operations (e.g., balance updates or inventory deductions), use database optimistic locking:

```sql
UPDATE account 
SET balance = balance - 100, version = version + 1 
WHERE id = 1001 AND version = 1;
```

If multiple concurrent requests arrive with `version = 1`, only the first request succeeds; subsequent requests update 0 rows and are safely ignored or rejected.

### 4. Distributed Locks (Redis / ZooKeeper)

Acquire a distributed lock using `order_id` or `biz_key` before processing:

```java
String lockKey = "lock:payment:" + orderId;
boolean acquired = redisLock.tryLock(lockKey, 10, TimeUnit.SECONDS);
if (!acquired) {
    throw new DuplicateRequestException("Payment request is currently being processed.");
}
try {
    // Check if order was already paid
    Order order = orderMapper.selectById(orderId);
    if (order.getStatus() == PAID) {
        return "SUCCESS";
    }
    // Execute payment logic
} finally {
    redisLock.unlock(lockKey);
}
```

---

## Summary

- **Unique Request Identifier**: Ensure every write request carries a unique key (`order_id` or `request_id`).
- **State Check Before Execution**: Check local DB or Redis to verify if the business entity is already processed (`STATUS = PAID`).
- **Enforce Single Processing**: Use database unique constraints or atomic Redis operations to prevent concurrent duplicate execution.

