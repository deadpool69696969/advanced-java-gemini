# ZooKeeper Common Application Scenarios

## Interview Question

What are common production use cases and application scenarios for ZooKeeper in distributed systems?

## Analysis

ZooKeeper is a centralized coordination service providing hierarchical tree-structured data nodes (znodes) with watches and leader election consensus capabilities.

---

## Key Use Cases

### 1. Distributed Coordination / Notification
- System A sends an asynchronous RPC/MQ task to System B.
- System A sets a ZooKeeper `Watcher` on a designated node `/tasks/task-1001`.
- When System B finishes processing, it updates `/tasks/task-1001`. ZooKeeper pushes a watch notification directly to System A.

![zookeeper-distributed-coordination](./images/zookeeper-distributed-coordination.svg)

### 2. Distributed Locks
- Use Ephemeral Sequential Nodes to implement fair, deadlock-free distributed locks.
- If multiple cluster nodes attempt to execute a critical section simultaneously, the node with the smallest sequence znode holds the lock, while other nodes watch the preceding node.

![zookeeper-distributed-lock-demo](./images/zookeeper-distributed-lock-demo.svg)

### 3. Service Discovery & Metadata / Configuration Management
- **Service Registry**: Dubbo, Kafka, and Canal use ZooKeeper to maintain cluster topology, active broker metadata, and consumer offsets.
- **Dynamic Configuration Center**: Pushing configuration changes (e.g. feature flags, database connection strings) to all connected clients instantly when znode data is updated.

![zookeeper-meta-data-manage](./images/zookeeper-meta-data-manage.png)

### 4. High Availability (HA) & Master Election
- Distributed master-slave systems (e.g., Hadoop HDFS NameNode HA, HBase HMaster) maintain active/standby state via ephemeral nodes.
- If the Active NameNode crashes, its ephemeral session drops. ZooKeeper triggers an election to promote the Standby NameNode to Active immediately.

![zookeeper-active-standby](./images/zookeeper-active-standby.svg)

