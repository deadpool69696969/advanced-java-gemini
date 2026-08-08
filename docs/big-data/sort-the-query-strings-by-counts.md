# How to Sort Queries by Frequency?

## Problem Description

Given 10 files of 1 GB each. Each line in every file contains a search query string. Queries can be duplicated across files. Sort all queries by their occurrence frequency.

## Solution Approach

### Method 1: HashMap (If unique queries fit in RAM)

If queries have high duplication (i.e., unique query count is relatively small), read all query lines into an in-memory `HashMap<String, Integer>` (query -> count), then sort the entries by frequency.

### Method 2: Divide and Conquer + External Merge Sort (If unique queries exceed RAM)

If unique queries exceed memory limits:

1. **Hash Partitioning**: Read all 10 files. For each query, compute `hash(query) % 10` to dispatch it into one of 10 sub-files. All identical queries will end up in the exact same sub-file.
2. **Local Sorting**: Process each sub-file individually. Count query frequencies using a `HashMap`, sort the unique queries by frequency, and write out sorted (query, count) pairs to disk.
3. **External Merge Sort**: Merge the sorted sub-files using k-way external merge sort based on frequency.

## Summary

- **Fits in RAM**: Load into `HashMap` and sort directly.
- **Exceeds RAM**: Hash partition into sub-files, sort each sub-file locally, and combine using **External Merge Sort**.

