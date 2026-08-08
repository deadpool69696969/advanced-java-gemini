# How to Find the Top 500 Numbers across 20 Sorted Arrays?

## Problem Description

Given 20 sorted arrays, each containing 500 sorted numbers. How do you find the Top 500 largest numbers across all $20 \times 500 = 10,000$ numbers?

## Solution Approach

Assuming each array is sorted in descending order:

1. Construct a **Max-Heap** of size equal to the number of arrays (20).
2. Insert the largest element (the first element, index 0) of each of the 20 arrays into the Max-Heap, along with references indicating which array and index it originated from.
3. Pop the root (largest value) from the Max-Heap, store it into the result list, and push the next element from the corresponding array into the Max-Heap.
4. Repeat step 3 until 500 elements have been popped. The accumulated 500 elements are the overall Top 500 numbers.

```java
import lombok.Data;

import java.util.Arrays;
import java.util.PriorityQueue;

@Data
public class DataWithSource implements Comparable<DataWithSource> {
    private int value;
    private int source; // Array source index
    private int index;  // Element index within the source array

    public DataWithSource(int value, int source, int index) {
        this.value = value;
        this.source = source;
        this.index = index;
    }

    @Override
    public int compareTo(DataWithSource o) {
        return Integer.compare(o.getValue(), this.value);
    }
}

class Test {
    public static int[] getTop(int[][] data) {
        int rowSize = data.length;
        int columnSize = data[0].length;

        int[] result = new int[columnSize];

        PriorityQueue<DataWithSource> maxHeap = new PriorityQueue<>();
        for (int i = 0; i < rowSize; ++i) {
            DataWithSource d = new DataWithSource(data[i][0], i, 0);
            maxHeap.add(d);
        }

        int num = 0;
        while (num < columnSize) {
            DataWithSource d = maxHeap.poll();
            result[num++] = d.getValue();
            if (num >= columnSize) {
                break;
            }

            d.setValue(data[d.getSource()][d.getIndex() + 1]);
            d.setIndex(d.getIndex() + 1);
            maxHeap.add(d);
        }
        return result;

    }

    public static void main(String[] args) {
        int[][] data = {
                {29, 17, 14, 2, 1},
                {19, 17, 16, 15, 6},
                {30, 25, 20, 14, 5},
        };

        int[] top = getTop(data);
        System.out.println(Arrays.toString(top)); // [30, 29, 25, 20, 19]
    }
}
```

## Summary

When solving multi-way merged K-way top selection on sorted streams/arrays, a Priority Queue (Heap) tracking origin pointers provides optimal efficiency.

