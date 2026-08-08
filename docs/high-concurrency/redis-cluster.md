# Principles of Redis Cluster Mode

## Interview Questions

Can you explain how Redis Cluster mode works? How are keys addressed in a cluster? What are the distributed addressing algorithms? Are you familiar with the Consistent Hashing algorithm?

## Interviewer's Psychology

A few years ago, if you wanted to deploy Redis across multiple nodes where each node stores a portion of the data, you had to **rely on middleware** such as `codis` or `twemproxy`. These Redis middleware solutions handle the distributed storage of your data across Redis instances on multiple machines while you simply read from and write to the middleware.

In recent years, Redis has evolved significantly through new versions. The current Redis Cluster mode allows you to deploy multiple Redis instances across multiple machines, with each instance storing a portion of the data. Furthermore, each Redis master instance can have slave instances attached, ensuring that if a master fails, it automatically switches to a slave.

In modern environments, Redis Cluster (the native cluster mode) is the standard. Therefore, an interviewer will likely fire off several questions regarding Redis Cluster. If you haven't used Redis Cluster, that's understandable—many people previously used clients like `codis`—but you should at least have researched how it works.

If your data volume is small and you primarily need to handle high concurrency and high performance (e.g., a few GBs of cache), a single machine might suffice. You could use replication (one master, multiple slaves) depending on your read throughput requirements, and then set up a Sentinel cluster to ensure high availability of the master-slave architecture.

Redis Cluster is primarily designed for **massive data + high concurrency + high availability** scenarios. Redis Cluster supports N master nodes, and each master can have multiple slave nodes. This allows Redis to scale horizontally. To support a larger cache volume, you simply add more master nodes horizontally, allowing each master to store more data.

## Interview Question Analysis

### Introduction to Redis Cluster

- Automatically shards data, with each master holding a portion of the data.
- Provides built-in high availability support; the cluster continues to function even if some masters are unavailable.

In a Redis Cluster architecture, each Redis node requires two open ports. For example, if one is 6379, the other is that port plus 10,000, which would be 16379.

Port 16379 is used for inter-node communication, known as the **cluster bus**. This communication is used for failure detection, configuration updates, and failover authorization. The cluster bus uses a separate binary protocol, the `gossip` protocol, for efficient data exchange between nodes, consuming less network bandwidth and processing time.

### Internal Communication Mechanism Between Nodes

#### Basic Communication Principles

There are two ways to maintain cluster metadata: Centralized and Gossip protocol. Redis Cluster nodes use the Gossip protocol for communication.

**Centralized** storage involves storing cluster metadata (node information, failures, etc.) on a specific node. A typical example of centralized metadata storage is `Storm` in the big data field. It is a distributed real-time computation engine with a centralized metadata storage structure, using Zookeeper (distributed coordination middleware) to store and maintain all metadata.

![zookeeper-centralized-storage](./images/zookeeper-centralized-storage.svg)

Redis uses the **Gossip** protocol to maintain cluster metadata. Every node holds a copy of the metadata. When a node experiences a metadata change, it continuously sends that metadata to other nodes so they can update their own records.

![Redis-gossip](./images/redis-gossip.png)

The **advantage of Centralized** storage is that metadata reads and updates are highly timely. Once metadata changes, it is immediately updated in the central store, and other nodes perceive the change as soon as they read it. The **disadvantage** is that all update pressure is concentrated in one place, which can lead to storage bottlenecks.

The **advantage of Gossip** is that metadata updates are decentralized. Update requests are spread across all nodes, reducing pressure. The **disadvantage** is that metadata updates have latency, which may cause some operations in the cluster to lag.

- **Port 10000**: Each node has a dedicated port for inter-node communication (service port + 10,000). For example, if the service port is 7001, the communication port is 17001. Nodes periodically send `ping` messages to several other nodes, and the receiving nodes respond with a `pong`.
- **Exchanged Information**: This includes failure information, node additions/removals, hash slot information, etc.

#### Gossip Protocol

The Gossip protocol includes several message types, such as `ping`, `pong`, `meet`, `fail`, etc.

- **meet**: A node sends a `meet` message to a new node to invite it into the cluster. The new node then begins communicating with other nodes.

```bash
Redis-trib.rb add-node
```

Internally, this sends a gossip `meet` message to the new node, notifying it to join the cluster.

- **ping**: Each node frequently sends `ping` messages to other nodes, containing its own status and the cluster metadata it maintains. Nodes exchange metadata through these pings.
- **pong**: The response to `ping` and `meet` messages. It contains the node's status and other information and is also used for information broadcasting and updates.
- **fail**: When a node determines another node has failed, it sends a `fail` message to all other nodes, notifying them that the specific node is down.

#### Deep Dive into Ping Messages

`ping` messages carry metadata. If they are too frequent, they can increase network load.

Each node executes 10 pings per second, selecting 5 nodes that haven't been communicated with for the longest time. However, if a node's communication delay reaches `cluster_node_timeout / 2`, a `ping` is sent immediately to avoid excessive metadata lag. For instance, if two nodes haven't exchanged data for 10 minutes, the cluster would suffer from severe metadata inconsistency. Therefore, `cluster_node_timeout` can be adjusted; increasing it reduces the `ping` frequency.

Each `ping` carries the node's own information plus information about 1/10th of the other nodes. It includes information for at least `3` other nodes and at most `total_nodes - 2` other nodes.

### Distributed Addressing Algorithms

- Hash algorithm (causes massive cache rebuilding)
- Consistent Hashing algorithm (automatic cache migration) + Virtual Nodes (automatic load balancing)
- Redis Cluster's Hash Slot algorithm

#### Hash Algorithm

When a key arrives, its hash value is calculated and then subjected to a modulo operation based on the number of nodes. The request is then routed to the corresponding master node. If a master node goes down, all subsequent requests will use the new (reduced) number of master nodes for the modulo operation. This causes **most requests to fail to retrieve valid cache data**, leading to a massive surge of traffic to the database.

![hash](./images/hash.png)

#### Consistent Hashing Algorithm

The Consistent Hashing algorithm organizes the entire hash value space into a virtual ring. The space is organized clockwise. Next, each master node (using its IP or hostname) is hashed to determine its position on the ring.

When a key arrives, its hash value is calculated to determine its position on the ring. From that position, you **"walk" clockwise** along the ring; the first master node encountered is where the key is located.

In Consistent Hashing, if a node goes down, the only affected data is the segment between that node and the previous node (the first node encountered moving counter-clockwise). Other nodes remain unaffected. Adding a node works similarly.

However, Consistent Hashing can lead to **cache hotspots** if there are too few nodes or if they are unevenly distributed. To solve this, the algorithm introduces **virtual nodes**. Multiple hashes are calculated for each physical node, placing virtual nodes at various positions on the ring. This ensures even data distribution and load balancing.

![consistent-hashing-algorithm](./images/consistent-hashing-algorithm.png)

#### Redis Cluster's Hash Slot Algorithm

Redis Cluster uses a fixed set of `16384` hash slots. For every `key`, the `CRC16` value is calculated and then taken modulo `16384` to determine the corresponding hash slot.

Each master in a Redis Cluster holds a subset of these slots. For example, with 3 masters, each might hold around 5,000 slots. Hash slots make adding or removing nodes very simple. To add a master, you move some hash slots from existing masters to the new one. To remove a master, you move its hash slots to the remaining masters. The cost of moving hash slots is very low. Client APIs can also ensure specific data stays in the same hash slot using `hash tags`.

If any machine goes down, the other nodes are unaffected because keys map to hash slots, not directly to machines.

![hash-slot](./images/hash-slot.png)

### Redis Cluster High Availability and Failover Principles

The high availability principles of Redis Cluster are very similar to those of Redis Sentinel.

#### Detecting Node Failure

If one node perceives another node as down, it marks it as `pfail` (**Subjective Failure**). If multiple nodes agree that the node is down, it becomes `fail` (**Objective Failure**). This is almost identical to the `sdown` and `odown` concepts in Sentinel.

If a node does not return a `pong` within the `cluster-node-timeout` period, it is considered `pfail`.

When a node marks another as `pfail`, it broadcasts this in its `gossip ping` messages. If **more than half** of the nodes mark it as `pfail`, the status escalates to `fail`.

#### Slave Filtering

When a master node goes down, one of its slave nodes must be selected to become the new master.

The system checks the disconnection time between each slave and the failed master. If the disconnection time exceeds `cluster-node-timeout * cluster-slave-validity-factor`, that slave is **disqualified** from becoming a master.

#### Slave Election

Each eligible slave sets an election time based on its replication offset from the master. Slaves with a larger offset (more data replicated) have an earlier election time, giving them priority.

All master nodes participate in the slave election by voting. If a slave receives votes from the majority of master nodes `(N/2 + 1)`, the election passes, and that slave is promoted to master.

The slave then executes the failover, transitioning from slave to master.

#### Comparison with Sentinel

The entire process is very similar to Sentinel. Redis Cluster is powerful because it natively integrates the functionalities of both replication and Sentinel.