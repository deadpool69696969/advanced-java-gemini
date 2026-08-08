# Smooth Migration Strategies for Database Sharding

## Interview Question

How do you transition an existing non-sharded database system to a sharded database architecture without downtime?

## Interviewer Intent

This question evaluates your end-to-end operational experience. Moving a live, single-node production database to a horizontally sharded architecture requires careful data migration and zero-downtime execution strategies.

## Migration Approaches

### 1. Offline Migration (Downtime Strategy)

The simplest migration pattern involves scheduled maintenance windows:

1. Announce a scheduled maintenance window (e.g., 00:00 - 06:00).
2. Stop application traffic to prevent write operations on the primary single-node database.
3. Run an automated ETL / migration script to read data from the old single table and bulk-insert into the sharded database tables.
4. Update application connection strings and deploy updated codebase pointing to the sharded database.
5. Perform validation checks and resume application traffic.

![database-shard-method-1](./images/database-shard-method-1.png)

### 2. Dual-Write Migration (Zero-Downtime Strategy)

The industry standard approach for live zero-downtime migrations:

1. **Enable Dual-Writes**: Update application code so all mutations (INSERT, UPDATE, DELETE) write to **both** the legacy single database and the new sharded database cluster.
2. **Historical Data Sync**: Run a background data pump to migrate historical records from the old database to the new sharded database. Use timestamp fields (e.g., `gmt_modified`) to prevent older records from overwriting newer dual-written records.
3. **Data Verification Loop**: Continuously run an asynchronous data verification job comparing records across both databases, resolving discrepancies until both systems are 100% synchronized.
4. **Cutover**: Switch application reads and primary operations to the sharded database and decommission dual-write logging to the legacy database.

![database-shard-method-2](./images/database-shard-method-2.png)
