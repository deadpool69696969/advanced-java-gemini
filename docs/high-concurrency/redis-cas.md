# Redis Concurrency Competition Issues

## Interview Question

What is the concurrency competition issue in Redis? How do you solve it? Are you familiar with the CAS (Compare-And-Swap) approach in Redis transactions?

## Interviewer's Mindset

This is a very common issue in production environments. It occurs when **multiple clients concurrently write** to the same key. For instance, data that should have arrived first might arrive later, resulting in incorrect data versioning. Alternatively, multiple clients might retrieve a key simultaneously, modify its value, and write it back; if the execution order is incorrect, the data becomes corrupted.

Furthermore, Redis natively provides a CAS-like optimistic locking mechanism to address this issue.

## Detailed Analysis

At any given moment, multiple system instances might attempt to update the same key. This can be resolved by implementing a distributed lock using ZooKeeper. Each system instance must acquire the distributed lock via ZooKeeper, ensuring that only one instance can operate on the key at any given time, while others are blocked from reading or writing.

![zookeeper-distributed-lock](./images/zookeeper-distributed-lock.svg)

The data you want to write to the cache is typically queried from MySQL and must also be persisted in MySQL. When writing to MySQL, a timestamp must be saved. When querying from MySQL, this timestamp should be retrieved along with the data.

Every time **before writing, check** whether the timestamp of the current value is newer than the timestamp of the value already in the cache. If it is, the write can proceed; otherwise, you must prevent the older data from overwriting the newer data.