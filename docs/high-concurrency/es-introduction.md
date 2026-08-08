# Introduction to Search Engines

## The Origins and Evolution of Lucene and Elasticsearch

Lucene is the most advanced and powerful search engine library available. However, developing directly with Lucene is extremely complex; even implementing basic features requires writing a massive amount of Java code and having a deep understanding of its underlying mechanics.

Elasticsearch is built on top of Lucene. It hides Lucene's complexity and provides simple, easy-to-use RESTful APIs and Java APIs (as well as client APIs for other programming languages).

- Distributed document store
- Distributed search and analytics engine
- Distributed architecture supporting petabyte-scale (PB) data

## Core Concepts of ES

### Near Realtime (NRT)

Near Realtime has two key implications:

- There is a slight delay (typically around 1 second) from the time data is written until it becomes searchable.
- Search and analytics queries executed against ES deliver response times on the scale of seconds or sub-seconds.

### Cluster

A cluster consists of one or more nodes. Which cluster a node belongs to is determined by its configuration. For small-to-medium applications, it is completely normal to start with a single-node cluster.

### Node

A node is a single server that is part of a cluster. Each node has a name, which is randomly assigned by default. By default, a node attempts to join a cluster named `elasticsearch`. If you spin up a cluster of nodes on the same network, they will automatically discover each other and form an `elasticsearch` cluster. A single node can also form an `elasticsearch` cluster on its own.

### Document & Field

A document is the smallest unit of data in ES. A document can represent a customer record, a product category, or an order, and it is usually expressed as a JSON object. Each type under an index can store multiple documents. A document consists of multiple fields, where each field represents a specific attribute.

```json
{
    "product_id": "1",
    "product_name": "iPhone X",
    "product_desc": "Apple Smartphone",
    "category_id": "2",
    "category_name": "Electronics"
}
```

### Index

An index is a collection of documents with similar structures, such as a product index. An index contains many documents and represents a logical grouping of similar or identical documents.

### Type

A type is a logical category or partition within an index. An index can contain one or more types. For example, a product index might contain multiple types: household goods, electronics, and fresh produce. Documents belonging to different types within the same index may contain different sets of fields.

### Shard

A single machine cannot store massive amounts of data. ES addresses this by dividing an index's data into multiple shards distributed across multiple servers. Sharding enables horizontal scalability, allowing you to store more data while distributing search and analytics workloads across multiple machines to boost throughput and performance. Technically, every shard is a fully functional, independent Lucene index.

### Replica

Any server can fail or crash at any time, which risks losing data stored in primary shards. To prevent this, you can create multiple replica shards for each shard. Replicas serve as failovers in case a primary shard fails, ensuring zero data loss. Additionally, replica shards can serve read requests to scale query throughput and performance. 

Primary shards are set once during index creation and cannot be changed afterward (default is 5). Replica shard counts can be updated dynamically at any time (default is 1). By default, an index consists of 10 shards in total: 5 primary shards and 5 replica shards. The minimum hardware requirement for high availability is 2 servers.

To put it simply, shards are divided into primary shards and replica shards. Primary shards are typically referred to just as "shards," while replica shards are commonly called "replicas."

![es-cluster-0](./images/es-cluster-0.png)

## ES Core Concepts vs. Relational DB Concepts

| ES | DB |
| --- | --- |
| index | Database |
| type | Table |
| document | Row |

The table above provides a simple conceptual analogy.