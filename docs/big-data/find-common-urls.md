# How to Find Common URLs from Two Massive Files?

## Problem Description

Given two files `a` and `b`, each containing 5 billion URLs. Each URL occupies 64 bytes. The memory limit is 4 GB. Find all common URLs shared between files `a` and `b`.

## Solution Approach

### 1. Divide and Conquer Strategy

Each URL occupies 64 bytes, so 5 billion URLs take approximately 320 GB of storage:

> 5,000,000,000 × 64 bytes ≈ 5 GB × 64 = 320 GB

Since the memory limit is only 4 GB, we cannot load all URLs into memory at once. For this type of problem, we generally adopt a **divide-and-conquer strategy**: partition the URLs in a file into multiple smaller sub-files based on a hash feature so that each sub-file does not exceed the memory limit.

**Step-by-step Execution**:

1. Traverse file `a`. For each URL, calculate `hash(URL) % 1000`, and store the URL into corresponding sub-files a<sub>0</sub>, a<sub>1</sub>, ..., a<sub>999</sub> based on the hash remainder. Each sub-file will be approximately 300 MB.
2. Traverse file `b` using the exact same hash function `hash(URL) % 1000` to partition URLs into sub-files b<sub>0</sub>, b<sub>1</sub>, ..., b<sub>999</sub>.
3. After partitioning, identical URLs will always end up in matching pairs of sub-files (i.e., a<sub>0</sub> matches b<sub>0</sub>, a<sub>1</sub> matches b<sub>1</sub>, etc.). Sub-files with different indices cannot contain common URLs.
4. Process each sub-file pair sequentially: Load all URLs from sub-file a<sub>i</sub> (where `i ∈ [0, 999]`) into a `HashSet`. Then read each URL from b<sub>i</sub> and check whether it exists in the `HashSet`. If present, it is a common URL and can be written out to the result file.

### 2. Is a Prefix Tree (Trie) Feasible?

Generally, URL lengths do not vary drastically, and many URLs share common prefix structures (e.g., `https://...`). A **Trie (Prefix Tree)** data structure can reduce storage overhead while maintaining fast query performance.

Let's evaluate whether loading everything directly into a Trie on a single machine is feasible:

- **Tree Height**: Up to 64 layers for a 64-character URL.
- **Children per Node**: URLs contain alphanumeric characters plus special symbols (`%`, `/`, `:`, etc.).
- **Data size constraint**: With 320 GB of raw URLs, a single machine with 4 GB memory cannot construct the full Trie in RAM without partitioning because node pointers and structural overhead in RAM would exceed available memory.

Therefore, even when using a Trie, we still rely on **Divide and Conquer** to partition the dataset into smaller sub-files (e.g., 300 MB each) that easily fit into memory alongside Trie or HashSet lookup structures.

## Summary

### Divide and Conquer Strategy

1. **Hash Partitioning**: Use `hash(URL) % N` to split large files into small sub-files.
2. **In-Memory Matching**: Use `HashSet` or `Trie` on corresponding sub-file pairs to identify duplicates efficiently.

