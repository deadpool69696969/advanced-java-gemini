# How to Handle Primary Key IDs?

## Interview Question

After database sharding (horizontal partitioning), how should primary key IDs be handled?

## Interviewer's Perspective

This is an inevitable challenge when implementing database sharding: how do you generate IDs? If you shard data across multiple tables, having each table start its auto-increment from 1 is incorrect. You need a **globally unique** ID. This is a fundamental requirement you must address in any production environment.

## Interview Question Analysis

### Database-Based Implementation Schemes

#### Database Auto-Increment ID

In this approach, every time your system needs an ID, it inserts a dummy record into a dedicated table in a database to retrieve an auto-incremented ID. Once obtained, this ID is used for the actual write operation in the sharded database.

The advantage is simplicity and ease of use. The **disadvantage is the bottleneck** caused by relying on a single database to generate IDs under high concurrency. If you must optimize this, you could create a dedicated service that fetches the current maximum ID, increments it by a batch size, updates the database, and returns the batch of IDs to the caller. However, **it remains dependent on a single database**.

**Suitable Scenarios**: You typically shard for two reasons: high concurrency on a single node or excessive data volume. If your **concurrency is low but data volume is high**, this scheme is acceptable, as a few hundred requests per second can easily be handled by a dedicated ID-generation table.

#### Database Sequences or Auto-Increment Step Offsets

You can achieve horizontal scalability by configuring database sequences or setting step offsets for auto-increment fields.

For example, if you have 8 service nodes, each node uses a sequence to generate IDs. Each sequence starts at a different value and increments by a step of 8.

![database-id-sequence-step](./images/database-id-sequence-step.svg)

**Suitable Scenarios**: This is a simple way to prevent ID collisions and meet performance targets. However, because the number of service nodes and the step size are fixed, it becomes difficult to scale if you need to add more service nodes later.

### UUID

The benefit is that IDs are generated locally without database interaction. The downside is that UUIDs are too long and consume significant space, making them **poor performers as primary keys**. More importantly, UUIDs are not ordered, which leads to excessive random write operations in B+ Tree indexes (sequential IDs allow for partial sequential writes). Furthermore, because they do not support sequential appends, the database must perform full inserts, which involves loading entire B+ Tree nodes into memory and writing them back to disk. This causes a significant performance drop, especially when records are large.

**Suitable Scenarios**: Use UUIDs for random filenames or reference numbers, but do not use them as primary keys.

```java
UUID.randomUUID().toString().replace("-", "") -> sfsdf23423rr234sfdaf
```

### Using System Current Time

This involves simply fetching the current timestamp. The problem is that **under high concurrency** (e.g., thousands of requests per second), **collisions will occur**, making this approach unsuitable. It is generally not recommended.

**Suitable Scenarios**: This is usually used by concatenating the current time with other business fields to form an ID. If this is acceptable for your business logic, you can combine various business field values with the current timestamp to create a globally unique identifier.

### Snowflake Algorithm

The Snowflake algorithm is a distributed ID generation algorithm open-sourced by Twitter, implemented in Scala. It generates a 64-bit `long` ID. One bit is unused, 41 bits represent the timestamp in milliseconds, 10 bits represent the worker machine ID, and 12 bits represent the sequence number.

-   **1 bit**: Unused. In binary, if the first bit is 1, the number is negative. Since we want positive IDs, the first bit is always 0.
-   **41 bits**: Timestamp in milliseconds. This can represent up to `2^41 - 1` values, which translates to approximately 69 years.
-   **10 bits**: Worker machine ID. This allows the service to be deployed on up to `2^10` (1024) machines. These 10 bits are typically split into 5 bits for the data center ID and 5 bits for the machine ID, allowing for 32 data centers and 32 machines per data center.
-   **12 bits**: Sequence number. This distinguishes different IDs generated within the **same millisecond**. It can represent `2^12 - 1 = 4095` unique IDs per millisecond (0 to 4095).

```sh
0 | 0001100 10100010 10111110 10001001 01011100 00 | 10001 | 1 1001 | 0000 00000000
```

```java
public class IdWorker {

    private long workerId;
    private long datacenterId;
    private long sequence;

    public IdWorker(long workerId, long datacenterId, long sequence) {
        // Sanity check: ensure datacenter and worker IDs are within 0-31
        if (workerId > maxWorkerId || workerId < 0) {
            throw new IllegalArgumentException(
                    String.format("worker Id can't be greater than %d or less than 0", maxWorkerId));
        }
        if (datacenterId > maxDatacenterId || datacenterId < 0) {
            throw new IllegalArgumentException(
                    String.format("datacenter Id can't be greater than %d or less than 0", maxDatacenterId));
        }
        System.out.printf(
                "worker starting. timestamp left shift %d, datacenter id bits %d, worker id bits %d, sequence bits %d, workerid %d",
                timestampLeftShift, datacenterIdBits, workerIdBits, sequenceBits, workerId);

        this.workerId = workerId;
        this.datacenterId = datacenterId;
        this.sequence = sequence;
    }

    private long twepoch = 1288834974657L;

    private long workerIdBits = 5L;
    private long datacenterIdBits = 5L;

    // 5 bits allow for 31 numbers, meaning machine ID must be within 32
    private long maxWorkerId = -1L ^ (-1L << workerIdBits);

    // Same for datacenter ID
    private long maxDatacenterId = -1L ^ (-1L << datacenterIdBits);
    private long sequenceBits = 12L;

    private long workerIdShift = sequenceBits;
    private long datacenterIdShift = sequenceBits + workerIdBits;
    private long timestampLeftShift = sequenceBits + workerIdBits + datacenterIdBits;
    private long sequenceMask = -1L ^ (-1L << sequenceBits);

    private long lastTimestamp = -1L;

    public long getWorkerId() {
        return workerId;
    }

    public long getDatacenterId() {
        return datacenterId;
    }

    public long getTimestamp() {
        return System.currentTimeMillis();
    }

    public synchronized long nextId() {
        long timestamp = timeGen();

        if (timestamp < lastTimestamp) {
            System.err.printf("clock is moving backwards.  Rejecting requests until %d.", lastTimestamp);
            throw new RuntimeException(String.format(
                    "Clock moved backwards.  Refusing to generate id for %d milliseconds", lastTimestamp - timestamp));
        }

        if (lastTimestamp == timestamp) {
            // Ensure sequence stays within 4096 range
            sequence = (sequence + 1) & sequenceMask;
            if (sequence == 0) {
                timestamp = tilNextMillis(lastTimestamp);
            }
        } else {
            sequence = 0;
        }

        lastTimestamp = timestamp;

        // Bitwise operations to construct the 64-bit ID
        return ((timestamp - twepoch) << timestampLeftShift) | (datacenterId << datacenterIdShift)
                | (workerId << workerIdShift) | sequence;
    }

    private long tilNextMillis(long lastTimestamp) {
        long timestamp = timeGen();
        while (timestamp <= lastTimestamp) {
            timestamp = timeGen();
        }
        return timestamp;
    }

    private long timeGen() {
        return System.currentTimeMillis();
    }

    // ---------------Test---------------
    public static void main(String[] args) {
        IdWorker worker = new IdWorker(1, 1, 1);
        for (int i = 0; i < 30; i++) {
            System.out.println(worker.nextId());
        }
    }
}
```

In summary, the 41 bits represent the current millisecond timestamp. The 5 bits for the **data center** ID and 5 bits for the **machine** ID are provided by you (up to 32 each). The remaining 12 bits for the sequence number handle collisions within the same millisecond, allowing for 4096 unique IDs per millisecond.

You can build a service using this utility class, initializing it for every machine in every data center. When a request arrives, you route it to the corresponding worker to generate the ID.

The Snowflake algorithm is highly reliable. If you are building a distributed system with high concurrency, this is an excellent choice, easily handling tens of thousands of requests per second.