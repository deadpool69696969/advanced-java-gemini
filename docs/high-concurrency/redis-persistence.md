# Redis Persistence Mechanisms: RDB vs. AOF

## Interview Question

What persistence options does Redis provide? What are the pros and cons of RDB and AOF, and how do they work under the hood?

## Interviewer Intent

Because Redis stores datasets in-memory, process crashes or server reboots result in data loss unless disk persistence is enabled. Understanding snapshotting (RDB) and append-only logging (AOF) is critical for disaster recovery and production state management.

## Deep Dive & Analysis

### RDB (Redis Database Snapshotting)

RDB creates point-in-time binary snapshots of the entire Redis memory dataset at scheduled intervals.

- **Pros**: Compact single-file snapshots; ideal for offsite cold backups; faster server restart recovery times; minimal performance impact during snapshotting (the main process forks a background child process via copy-on-write `fork()`).
- **Cons**: Potential data loss window between snapshot intervals (e.g., 5-minute snapshot intervals can lose up to 5 minutes of data during sudden crashes); `fork()` on very large memory instances can cause momentary latency spikes.

### AOF (Append-Only File)

AOF logs every write command received by the server to an append-only log file on disk.

- **Pros**: Higher data durability (configurable `fsync` every second limits data loss window to at most 1 second); human-readable command log allows point-in-time recovery from accidental commands (e.g., removing a `FLUSHALL` statement before rewrite); background rewrite (`BGREWRITEAOF`) compacts log file size.
- **Cons**: Larger file sizes compared to RDB binary snapshots; slightly lower write throughput compared to pure RDB due to `fsync` overhead.

### Recommended Production Strategy

Enable **both RDB and AOF**:

- Use **AOF** as the primary recovery source on restart for maximum data completeness.
- Use **RDB** for automated cold backups and fast secondary disaster recovery.
