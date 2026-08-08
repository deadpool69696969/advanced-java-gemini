# Common Patterns for TopK Problems in Big Data

TopK problems are among the most frequently encountered challenges in massive dataset processing. When designing algorithms and data structures, key considerations include memory bounds, data types, execution frequency, and primary performance bottlenecks (time vs. space complexity).

Common TopK problem variations:
1. Find the 10 largest integers among 100 `int`s.
2. Find the 10 largest integers among 1 billion `int`s (unordered output).
3. Find the 10 largest integers among 1 billion `int`s (sorted output).
4. Find the 10 largest non-repeating integers among 1 billion `int`s.
5. Find the 10 largest integers across 10 arrays containing 100 million `int`s each.
6. Find the 10 largest string-formatted numbers among 1 billion strings (one-time query).
7. Find the Top K largest string-formatted numbers among 1 billion strings (repeated queries with random $K$).

---

## 1. Heap Method (Min-Heap / Max-Heap)

Maintains a **Min-Heap** of size $K$. As new elements arrive:
- If the new element is smaller than or equal to the heap top, skip it.
- If it is larger, pop the heap top and insert the new element.

At the end of the stream, the $K$ elements in the Min-Heap represent the global Top $K$.

```cpp
int main() {
    const int topK = 3;
    vector<int> vec = {4, 1, 5, 8, 7, 2, 3, 0, 6, 9};
    priority_queue<int, vector<int>, greater<>> pq; // Min-Heap
    for (const auto& x : vec) {
        pq.push(x);
        if (pq.size() > topK) {
            pq.pop(); // Pop smallest element in heap
        }
    }

    while (!pq.empty()) {
        cout << pq.top() << endl; // Output: 7, 8, 9
        pq.pop();
    }
    return 0;
}
```

> In Java, `PriorityQueue` provides identical functionality.

## 2. Quickselect Method (QuickSort Variant)

Quickselect modifies QuickSort partitioning. Instead of sorting both halves recursively, it only recurses into the side containing the $K$-th pivot index.

- **Optimal Time Complexity**: $O(N)$
- **Average Time Complexity**: $O(N)$
- **Note**: The resulting Top $K$ elements are unordered.

```cpp
int partition(vector<int>& arr, int begin, int end) {
    int left = begin;
    int right = end;
    int pivot = arr[begin];

    while (left < right) {
        while (left < right && arr[right] >= pivot) { right--; }
        while (left < right && arr[left] <= pivot) { left++; }
        if (left < right) { swap(arr[left], arr[right]); }
    }

    swap(arr[begin], arr[left]);
    return left;
}

void partSort(vector<int>& arr, int begin, int end, int target) {
    if (begin >= end) return;

    int pivot = partition(arr, begin, end);
    if (target < pivot) {
        partSort(arr, begin, pivot - 1, target);
    } else if (target > pivot) {
        partSort(arr, pivot + 1, end, target);
    }
}

vector<int> getMaxNumbers(vector<int>& arr, int k) {
    int size = (int)arr.size();
    int target = size - k;
    partSort(arr, 0, size - 1, target);
    vector<int> ret(arr.end() - k, arr.end());
    return ret;
}

int main() {
    vector<int> vec = {4, 1, 5, 8, 7, 2, 3, 0, 6, 9};
    auto ret = getMaxNumbers(vec, 3);
    for (auto x : ret) {
        cout << x << endl; // Output: 7, 8, 9 (unordered)
    }
    return 0;
}
```

## 3. Bitmap Method

When datasets are extremely large but bounded within a known integer range (e.g. $[0, 10^9]$), Bitmaps can represent presence and frequency using minimal memory.

Combining Bitmaps with Skip Lists or RLE (Run-Length Encoding) can compress continuous bit ranges further.

## 4. Hash Partitioning Method

For string-formatted numerical queries or key-value frequency counting, hash bucketing partitions large data across disk files or distributed nodes.

## 5. Trie Tree Method

Prefix trees (Trie) construct in-memory indices for fast string queries, especially when sorting URLs or dictionary strings under repeated queries.

![](./images/topk-trie.png)

## 6. Hybrid Approaches

In production distributed systems (e.g., 10 nodes logging 10,000 request durations each to extract the overall Top 50 slowest requests):

- **Approach 1**: Quickselect local Top 50 on each node -> Merge 500 local candidates -> Quickselect global Top 50 -> Sort final 50 items.
- **Approach 2**: Heap-sort local Top 50 on each node -> Multi-way merge stream using a size-50 Min-Heap.

## Summary

There is no single "best" algorithm. Choose the optimal combination based on memory constraints, input distribution, stream vs. static data, and single vs. repeated query requirements.

