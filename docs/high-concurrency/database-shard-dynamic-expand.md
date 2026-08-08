# Dynamic Resharding and Expansion Strategies for Databases

## Interview Question

How do you design a database sharding scheme that supports smooth dynamic expansion and contraction?

## Interviewer Intent

This question evaluates your forward-looking architecture design capabilities. Adding new database nodes to an existing sharded database usually requires massive data rebalancing. Designing for future expansion upfront minimizes migration overhead.

## Deep Dive & Analysis

### 1. Hard Resharding (Offline Data Migration)

Re-sharding data across an increased number of database nodes (e.g., expanding from 4 nodes to 8 nodes) via offline data copy scripts is time-consuming and introduces downtime risk on high-volume datasets.

### 2. Upfront Virtual Sharding Strategy

The recommended practice is allocating a large fixed number of logical shards (e.g., 32 database schemas $\times$ 32 tables = **1024 logical tables**) mapped onto a smaller number of physical database server instances initially.

#### Routing Hash Formula

$$\text{DB Index} = (\text{Order ID} \pmod{32})$$
$$\text{Table Index} = ((\text{Order ID} / 32) \pmod{32})$$

| Order ID | DB Index (`id % 32`) | Table Index (`(id / 32) % 32`) |
| :--- | :--- | :--- |
| 259 | 3 | 8 |
| 1189 | 5 | 5 |
| 352 | 0 | 11 |
| 4593 | 17 | 15 |

#### Scaling Operations

When throughput or storage capacity limits are reached:

1. Provision additional physical MySQL instances (e.g., expanding physical hosts from 4 to 8 or 16).
2. Migrate existing logical database schemas to new physical instances using database replication / transport tools.
3. Update system routing configuration to reflect new physical server endpoint mappings without modifying hashing rules or application code logic.
