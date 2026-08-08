# Redis vs. ZooKeeper Distributed Locks

## Interview Question

What are common ways to implement distributed locks? How do you design a distributed lock with Redis? Can you use ZooKeeper (ZK) to design a distributed lock? Which implementation is more performant and reliable?

## Analysis

In distributed systems, distributed locks are extremely common for protecting shared resources against concurrent access across multiple service instances.

---

## 1. Redis Distributed Locks

The official algorithm supported by Redis is the `Redlock` algorithm.

Key requirements for a distributed lock:
- **Mutual Exclusion**: Only one client can hold the lock at any time.
- **Deadlock-Free**: Locks automatically expire via TTL even if clients crash.
- **Fault Tolerance**: As long as a majority of Redis master nodes are active, clients can acquire/release locks.

### Standard Redis Lock (`SET NX EX`)

The basic implementation uses `SET key value [EX seconds] [PX milliseconds] NX`:
- `NX`: Sets key only if it does not already exist.
- `PX milliseconds`: Sets lock expiration time in milliseconds.

```bash
SET lock_resource random_uuid_value PX 30000 NX
```

To release the lock safely, execute a Lua script to ensure you only delete the lock if the value matches your `random_uuid_value`:

```lua
if redis.call("get", KEYS[1]) == ARGV[1] then
    return redis.call("del", KEYS[1])
else
    return 0
end
```

**Why random_uuid_value?**
If a client takes longer than 30s to finish processing, the lock auto-expires. Another client acquires the lock. When the first client finishes, it must not accidentally delete the second client's lock.

**Drawbacks of Single-Node / Master-Slave Redis:**
If Master crashes before replicating the lock key to Slave, Slave promotes to Master, and another client can acquire the same lock simultaneously.

### Redlock Algorithm

To solve the single point of failure and asynchronous replication issues, `Redlock` uses $N$ independent Redis masters (e.g. 5 masters):

1. Get current timestamp $T_1$ in milliseconds.
2. Sequentially try to acquire lock on all 5 nodes with a short timeout per node (e.g., 5-50 ms).
3. If lock is acquired on a majority of nodes ($\ge 3$ out of 5) and total elapsed time $T_2 - T_1 < \text{TTL}$, the lock acquisition succeeds.
4. If failed, release locks on all nodes that were successfully acquired.

---

## 2. ZooKeeper Distributed Locks

ZooKeeper distributed locks use **Ephemeral Nodes** or **Ephemeral Sequential Nodes**.

### Ephemeral Sequential Node Strategy (Fair Lock)

1. Under a lock root znode (e.g., `/locks/product-1`), clients create an `EPHEMERAL_SEQUENTIAL` node (e.g., `/locks/product-1/0000000001`).
2. Fetch children under `/locks/product-1` and sort them.
3. If the created node has the smallest sequence number, the client holds the lock.
4. Otherwise, register a `Watcher` on the node immediately preceding its own node (e.g., node `...0002` watches `...0001`).
5. When node `...0001` is deleted, ZooKeeper notifies node `...0002`, which then acquires the lock.

```java
public class ZooKeeperDistributedLock implements Watcher {
    private ZooKeeper zk;
    private String locksRoot = "/locks";
    private String productId;
    private String lockNode;
    private String waitNode;
    private CountDownLatch latch;

    public boolean tryLock() throws Exception {
        lockNode = zk.create(locksRoot + "/" + productId, new byte[0], 
            ZooDefs.Ids.OPEN_ACL_UNSAFE, CreateMode.EPHEMERAL_SEQUENTIAL);

        List<String> locks = zk.getChildren(locksRoot, false);
        Collections.sort(locks);

        if (lockNode.equals(locksRoot + "/" + locks.get(0))) {
            return true; // Acquired lock
        }

        int previousIndex = locks.indexOf(lockNode.substring(locksRoot.length() + 1)) - 1;
        this.waitNode = locks.get(previousIndex);
        return false;
    }

    public void unlock() {
        try {
            zk.delete(lockNode, -1);
            zk.close();
        } catch (Exception e) {
            e.printStackTrace();
        }
    }
}
```

---

## Comparison: Redis vs. ZooKeeper Locks

| Feature | Redis Distributed Lock | ZooKeeper Distributed Lock |
| :--- | :--- | :--- |
| **Lock Acquisition** | Active polling (`retry` loop) | Passive event notification (`Watcher`) |
| **Performance** | Extremely high QPS (in-memory) | Moderate QPS (znode creation overhead) |
| **Reliability** | Redlock complex to configure | Very high (ZooKeeper CP consensus) |
| **Client Crash** | Auto-expires after TTL | Instant session drop deletes ephemeral node |
| **Herding Effect** | High polling load | Avoided via Sequential Nodes (`watch previous`) |

## Summary

- Use **Redis (Redisson)** when throughput/QPS is paramount and small risk of lock loss during master failover is tolerable.
- Use **ZooKeeper (Curator)** when strict correctness, simplicity, and event-driven waiting are preferred over raw QPS throughput.

