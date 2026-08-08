# How to Find the Median among 500 Million Numbers?

## Problem Description

Find the median among 500 million numbers. The median is the middle value when data is sorted.
If $N$ is odd, the median is the $\frac{N+1}{2}$-th number.
If $N$ is even, the median is the average of the $\frac{N}{2}$-th and $(\frac{N}{2}+1)$-th numbers.

## Solution Approach

### Method 1: Dual Heaps (Max-Heap + Min-Heap)

Maintain a Max-Heap for the smaller half of numbers and a Min-Heap for the larger half of numbers.
Ensure the size difference between the two heaps does not exceed 1.

- If total count $N$ is **even**, the median is the average of the two heap roots.
- If total count $N$ is **odd**, the median is the root of the larger heap.

```java
class MedianFinder {

    private PriorityQueue<Integer> maxHeap;
    private PriorityQueue<Integer> minHeap;

    public MedianFinder() {
        maxHeap = new PriorityQueue<>(Comparator.reverseOrder());
        minHeap = new PriorityQueue<>(Integer::compareTo);
    }

    public void addNum(int num) {
        if (maxHeap.isEmpty() || maxHeap.peek() > num) {
            maxHeap.offer(num);
        } else {
            minHeap.offer(num);
        }

        int size1 = maxHeap.size();
        int size2 = minHeap.size();
        if (size1 - size2 > 1) {
            minHeap.offer(maxHeap.poll());
        } else if (size2 - size1 > 1) {
            maxHeap.offer(minHeap.poll());
        }
    }

    public double findMedian() {
        int size1 = maxHeap.size();
        int size2 = minHeap.size();

        return size1 == size2
            ? (maxHeap.peek() + minHeap.peek()) * 1.0 / 2
            : (size1 > size2 ? maxHeap.peek() : minHeap.peek());
    }
}
```

> See [LeetCode No.295: Find Median from Data Stream](https://leetcode.com/problems/find-median-from-data-stream/)

This in-memory dual-heap approach requires ~2 GB RAM for 500 million 32-bit integers. If RAM is constrained (e.g. < 2 GB), use Method 2.

### Method 2: Divide and Conquer (Binary Bit Bucket Partitioning)

Partition numbers based on their binary bit representations:
1. Scan the 500 million numbers. Partition into two sub-files `f0` and `f1` based on the most significant bit (MSB / sign bit).
2. Count the elements in `f0` and `f1` to determine which file contains the median (e.g., if `f1` contains 100M numbers, the median lies at the 150M-th index inside `f0`).
3. Recursively partition the candidate sub-file using the next bit (2nd MSB) until the sub-file is small enough to fit into memory.
4. Load the final small sub-file into RAM, sort it, and select the median element.

## Summary

Use **Dual Heaps** for real-time streaming/small data in RAM, and **Bitwise Divide & Conquer** for huge disk-bound datasets.

