# How to Find the Top 10 Most Popular Search Query Strings?

## Problem Description

A search engine logs all search query strings entered by users. Each query string is up to 255 bytes long.

Suppose there are 10 million query entries in total. Although the total count is 10 million, after removing duplicates, there are fewer than 3 million unique query strings. Find the Top 10 most popular query strings (highest frequencies) with a memory limit of 1 GB.

## Solution Approach

10 million queries × 255 bytes ≈ 2.55 GB raw data. However, since there are only 3 million unique query strings, we can optimize space efficiency.

### Method 1: Divide and Conquer

Partition the log entries into multiple small files using hash modulo. Count frequencies in each sub-file using a `HashMap` and retrieve the local Top 10 queries. Finally, merge local Top 10s using a size-10 **Min-Heap** to get the global Top 10.

### Method 2: HashMap + Min-Heap

Since unique query strings count ≤ 3 million, we can fit all unique queries into a `HashMap<String, Integer>` in RAM:
- Space required: 3,000,000 × (255 bytes + 4 bytes integer) ≈ 777 MB, well within the 1 GB memory limit.

**Execution Steps**:
1. Scan the log dataset line by line to build the `HashMap` (Time complexity: O(N)).
2. Maintain a **Min-Heap** of size 10 while iterating over the `HashMap` entries (Time complexity: O(N log 10)).
3. Output the 10 entries remaining in the Min-Heap.

### Method 3: Trie (Prefix Tree) + Min-Heap

When query strings share common prefixes, a **Trie** can be used instead of a `HashMap` to store counts at leaf/terminal nodes. Then use a size-10 Min-Heap to select the top 10.

## Summary

`Trie` and `HashMap` combined with a **Min-Heap** are the standard solutions for Top K query string frequency problems.

