# Elasticsearch Production Cluster Architecture

## Interview Question

What is the deployment architecture of your Elasticsearch production cluster? What is the approximate volume of data per index? How many shards are allocated per index?

## Interviewer Intent

This question, like production Redis and MySQL sharding, is standard in technical interviews. The interviewer wants to know how your production environment is deployed. In short, it evaluates whether you have real hands-on production experience operating an Elasticsearch cluster.

Candidates without real production experience—who haven't deployed ES clusters on cloud or bare-metal instances, or handled tens to hundreds of millions of documents—may lack familiarity with production details.

If you have only worked with local demos, stay calm and articulate a clear, practical architecture to demonstrate real-world familiarity.

## Deep Dive & Analysis

If you have operated production ES, you will be familiar with your cluster specifications: number of node instances, index count, data volume per index, and shard allocation.

If you lack direct exposure, present a realistic baseline configuration:

- **Cluster Setup**: 5 dedicated nodes, each configured with 6 CPU cores and 64 GB RAM (total cluster memory: 320 GB).
- **Data Throughput**: ~20 million daily new records (~500 MB/day), accumulating to ~600 million records (~15 GB) monthly. Running over several months, total cluster data volume is ~100 GB.
- **Index Strategy**: 5 active indices tailored to domain entities. Each index contains ~20 GB of data. Each index is configured with 8 shards (3 additional shards over the default of 5).

This demonstrates a clear, production-ready understanding.
