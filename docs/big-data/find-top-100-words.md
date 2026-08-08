# How to Find Top 100 Frequent Words in Massive Data?

## Problem Description

Given a 1 GB file where each line contains a word (up to 16 bytes per word). The memory limit is 1 MB. Return the top 100 most frequent words (Top 100).

## Solution Approach

Due to memory constraints, we cannot load the entire file into memory at once. Therefore, we use a **divide-and-conquer strategy** to split the large file into small sub-files under 1 MB each.

**Step-by-step Execution**:

1. **Hash Partitioning**: Read the large file line by line. For each word `x`, compute `hash(x) % 5000` and write word `x` into sub-file a<sub>i</sub> (where `i = hash(x) % 5000`). This generates 5,000 sub-files of ~200 KB each. If any sub-file still exceeds 1 MB, recursively re-hash that sub-file into smaller pieces.
2. **Local Frequency Count**: Process each sub-file one by one. Read words into a `HashMap<String, Integer>` (word -> frequency count).
3. **Global Top 100 Selection**: Maintain a **Min-Heap** of size 100 to find the overall top 100 most frequent words:
   - For each word and its frequency across sub-files, compare it with the min-heap root (the word with the 100th highest frequency currently in the heap).
   - If the current word's frequency is greater than the min-heap root, replace the root with this word and heapify.
   - After processing all sub-files, the 100 words remaining in the min-heap are the Top 100 most frequent words.

## Summary

1. **Divide and Conquer**: Use Hash modulo to split large files.
2. **Frequency Count**: Use `HashMap` for local counting.
3. **TopN Selection**: Use a **Min-Heap** for Top N **largest/most frequent** elements; use a **Max-Heap** for Top N **smallest/least frequent** elements.

