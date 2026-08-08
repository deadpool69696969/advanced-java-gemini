# How to Find the IP with the Most Visits on a Given Day?

## Problem Description

Given a massive log file stored on disk that cannot be loaded directly into memory, extract the single IP address that visited the website the most times on a specific day.

## Solution Approach

1. **Filtering**: Filter the log file to extract log entries belonging to the specified day into a separate log file.
2. **Hash Partitioning**: Read the filtered log file line by line. For each IP address, compute `hash(IP) % 1024` and write it to sub-file a<sub>i</sub> (where `i ∈ [0, 1023]`). Identical IPs will end up in the same sub-file.
3. **Local Frequency Count**: For each sub-file, build a `HashMap<String, Integer>` to count occurrences of each IP address. Track the single IP with the maximum count in that sub-file.
4. **Global Maximum**: Compare the local maximum IP counts across all 1,024 sub-files to determine the global IP address with the most visits.

> Note: Since we only need the single most frequent IP (Top 1), we do not need a heap—simply maintain a `maxCount` variable and `maxIP` reference as we iterate.

## Summary

1. **Divide and Conquer**: Hash modulo to partition log files into small sub-files.
2. **Frequency Count**: Use `HashMap` per sub-file.
3. **Global Max**: Compare local maximums across sub-files.

