# Distributed Architecture Principles of Elasticsearch

## Interview Question

How does Elasticsearch implement its distributed architecture?

## Interviewer Intent

Elasticsearch (ES) built on Apache Lucene is the dominant open-source distributed search engine. Understanding ES distributed mechanics—indices, shards, replicas, and node roles—demonstrates baseline knowledge of distributed search architecture.

## Deep Dive & Analysis

Elasticsearch runs across cluster nodes as an integrated distributed cluster.

### Core Data Modeling Abstractions

```
index -> type -> mapping -> document -> field
```

An **Index** in ES is analogous to a database in relational systems (e.g., `order_idx`).

> **Note**: Mapping types (`type`) were deprecated in ES 6.x and fully removed in ES 7.x. In modern ES versions, an Index contains a single mapping definition representing documents.

- **Document**: JSON object representing an individual record (analogous to a database row).
- **Field**: Key-value pair inside a Document (analogous to a database column).

![es-index-type-mapping-document-field](./images/es-index-type-mapping-document-field.png)

### Sharding & Horizontal Scaling

An index is divided into multiple **Shards**:

- **Primary Shards**: Hold subsets of the index data. Distributing primary shards across multiple nodes enables horizontal scaling beyond single-node storage capacity and parallelizes query execution across cluster nodes.
- **Replica Shards**: Redundant copies of primary shards. Primary shards replicate writes to replica shards, providing high availability and load balancing for read queries.

![es-cluster](./images/es-cluster.png)

### Node Roles & Cluster Management

- **Master Node**: Elected by cluster consensus to manage cluster state, index creation/deletion, and shard allocation.
- **Data Nodes**: Hold primary and replica shards, executing data indexing and search requests. If a node hosting a primary shard fails, the Master node promotes a corresponding replica shard on another node to primary automatically.
