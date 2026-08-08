# How to Find Non-Repeating Integers in Massive Data?

## Problem Description

Find all non-repeating integers among 250 million integers. Note: Memory is insufficient to hold all 250 million integers directly.

## Solution Approach

### Method 1: Divide and Conquer

Similar to previous problems, partition the 250 million integers into multiple smaller sub-files using hash modulo. Use `HashSet`/`HashMap` in each sub-file to find non-repeating integers, then merge the results.

### Method 2: 2-Bit Bitmap

A **Bitmap** uses individual bits to represent element states, drastically saving memory.

For 32-bit signed integers (2<sup>32</sup> total possible integers), we can represent each integer's state using **2 bits**:

-   `00`: The number has not appeared yet.
-   `01`: The number has appeared exactly once (non-repeating).
-   `10`: The number has appeared multiple times (repeating).

#### Memory Calculation:
2<sup>32</sup> possible integer values × 2 bits = 2<sup>33</sup> bits = 1 GB RAM.

#### Execution Steps:
1. Initialize a 2-bit bitmap array of 2<sup>32</sup> states in memory (takes 1 GB RAM).
2. Read the 250 million integers sequentially:
   - If the corresponding 2-bit state is `00`, update it to `01`.
   - If it is `01`, update it to `10`.
   - If it is `10`, leave it unchanged.
3. After scanning, iterate through the bitmap array and output all integer values whose 2-bit state is `01`.

## Summary

When identifying duplicate or unique integer occurrences, **Bitmaps (2-bit variants)** offer O(1) time complexity and extremely high space efficiency.

