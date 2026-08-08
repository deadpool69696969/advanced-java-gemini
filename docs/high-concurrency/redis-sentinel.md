# Redis High Availability with Sentinel Clusters

## Overview

Redis Sentinel is a distributed monitoring system providing high availability, monitoring, notifications, and automated failover for primary-secondary Redis deployments.

## Core Responsibilities of Sentinel

- **Monitoring**: Continuously checks if master and replica nodes are responding to ping heartbeats.
- **Notification**: Alerts administrators or external infrastructure monitoring tools when an instance fails.
- **Automatic Failover**: Promotes a replica to master if the current primary node experiences an unrecoverable failure.
- **Configuration Provider**: Acts as a service discovery authority for application clients, returning current master addresses.

## Quorum and Majority Consensus

A Sentinel cluster requires at least 3 nodes to form a resilient quorum.

```
       +----+
       | M1 |
       | S1 |
       +----+
          |
+----+    |    +----+
| R2 |----+----| R3 |
| S2 |         | S3 |
+----+         +----+
```

- **Subjective Down (SDOWN)**: A single Sentinel instance loses contact with a master node for `down-after-milliseconds`.
- **Objective Down (ODOWN)**: A quorum (`quorum`) of Sentinel nodes agree that the master node is unresponsive.
- **Failover Leader Election**: Sentinels elect a leader node via Raft consensus (requiring a `majority` vote) to execute failover promotion.

## Preventing Split-Brain Data Loss

During network partitions (split-brain), a isolated master may continue accepting writes while Sentinels promote a new master. Configure minimum write acknowledgments to limit write loss during partitions:

```bash
min-slaves-to-write 1
min-slaves-max-lag 10
```

If replicas lag by more than 10 seconds or disconnect, the primary rejects new write requests, bounding potential data loss to 10 seconds of writes.
