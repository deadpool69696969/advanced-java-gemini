# Redis Production Deployment Strategy

## Interview Question

How is Redis deployed in your production environment?

## Interviewer Intent

The interviewer wants to verify whether you understand the deployment architecture of your company's production Redis infrastructure. Key questions include: Is it master-replica or clustered? Which clustering solution is used? How is high availability ensured? Is persistence enabled for disaster recovery? How much memory is allocated to Redis instances? What parameters are tuned? What QPS did stress testing yield?

Engineers operating production systems should have clear answers to these operational details.

## Deep Dive & Analysis

A typical production setup:

- **Redis Cluster Architecture**: 10 instances across 10 machines—5 primary nodes paired with 5 replica nodes (1 replica per primary). All 5 primaries serve read/write traffic.
- **Throughput**: Peak QPS can reach ~50,000 requests per second per node, providing a total aggregate throughput of up to 250,000 QPS across 5 primary nodes.
- **Hardware Specs**: 32 GB RAM + 8 CPU cores + 1 TB SSD per node. Up to 10 GB RAM is allocated per Redis process (keeping individual Redis process memory under 10 GB prevents long fork latencies during snapshotting).
- **Capacity**: 5 active primary nodes provide 50 GB total memory.
- **High Availability**: Each primary node has a dedicated replica. Automatic failover triggers Sentinel or Cluster promotion if a primary goes down.
- **Data Footprint**: E-commerce product catalog data (~10 KB per record). 100 records = 1 MB; 100,000 records = 1 GB. Holding 2,000,000 product items in memory consumes ~20 GB (<50% of available cluster capacity). Peak throughput averages ~3,500 requests/sec.

In larger enterprises, dedicated infrastructure team members manage and operate Redis cluster infrastructure.
