# Optimizing Elasticsearch Query Performance

## Interview Question

How do you optimize Elasticsearch query performance for large-scale datasets (hundreds of millions to billions of documents)?

## Deep Dive & Analysis

Elasticsearch performance tuning relies heavily on understanding Linux filesystem caching, document modeling, and index lifecycle strategies.

![es-search-process](./images/es-search-process.png)

### Key Optimization Strategies

#### 1. Maximize Filesystem OS Cache Space

Elasticsearch relies heavily on the operating system's `filesystem cache` to hold Lucene index segments (`.idx` files) in memory.
- Ensure total filesystem cache memory across cluster nodes can store a significant portion of active index files.
- Store only searchable fields in ES document mappings (e.g., `id`, `title`, `category_id`). Store bulky full-row document attributes in external key-value databases (e.g., HBase or MySQL) and query full records by `doc_id` after obtaining search results from ES.

#### 2. Index Pre-warming (Cache Warmup)

For high-traffic search terms or hotspot data, run automated background scripts to pre-query hotspot data, loading Lucene index segments into the OS filesystem cache prior to user traffic spikes.

#### 3. Hot/Cold Architecture Isolation

Separate high-traffic active indices (Hot Indices) from historical archival indices (Cold Indices) on separate dedicated cluster hardware nodes to prevent cold query disk I/O from evicting active hot data from the OS cache.

#### 4. Denormalized Document Modeling

Avoid runtime `join`, `nested`, or `parent-child` parent queries in ES. Denormalize data at write time so documents are flattened and pre-joined before indexing into ES.

#### 5. Deep Pagination Optimization

Standard deep pagination (`from` + `size`) becomes exponentially expensive as page depth increases because every shard must fetch `from + size` documents to a coordinating node for sorting.
- Restrict deep pagination in UI applications.
- Use `scroll API` or `search_after` for sequential cursor-based pagination.
