# How can you determine if a number exists in a large amount of data?

## Problem Description

Given 4 billion unique, unsorted unsigned integers, and then given a number, how can you quickly determine if that number is among the 4 billion integers?

# Solution Approach

### Method 1: Divide and Conquer

The divide-and-conquer method can still be used to solve this problem, and the method is similar to that before, so I won't go into details again.

### Method 2: Bitmap method

Since the range of unsigned int numbers is [range] `[0, 1 << 32)`, we use `1<<32=4,294,967,296` [number] bits to represent each number. Initially, all bits are 0, so the total memory required is: 4,294,967,296 bits ≈ 512MB.

We read these 4 billion integers and set the corresponding bits to 1. Then we read the number to be queried and check if the corresponding bit is 1. If it is 1, it means the number exists; if it is 0, it means the number does not exist.

## Method Summary

**Bitmap methods are a highly efficient way to determine whether a number exists or is repeated .**

## To solve this problem in Java, we face a new constraint that we didn't have with the 8-digit phone numbers: 

Java arrays and BitSet are indexed by signed 32-bit integers (int), which top out at 2<sup>31</sup> - 1 (2,147,483,647).

Because unsigned integers can go up to 4,294,967,295 (2<sup>32</sup> - 1), a standard Java BitSet will throw an IndexOutOfBoundsException. We must handle this explicitly.

## Method Solution 1: Divide and Conquer (External Bucket Sorting)

If memory was strictly constrained to say, 10MB or 20MB (meaning we couldn't even allocate the 512MB bitmap), we use the Divide and Conquer approach.

We read the massive file once and distribute the numbers into 64 smaller file blocks (buckets) based on their highest bits. To check if a number exists, we only load the single small bucket file where that number belongs.

```
import java.io.*;
import java.util.HashSet;
import java.util.Set;

public class DivideAndConquerSearch {

    private static final int NUM_BUCKETS = 64;
    // How many numbers belong in each file bucket
    private static final long BUCKET_SIZE = (1L << 32) / NUM_BUCKETS; 
    private static final String BUCKET_DIR = "temp_buckets/";

    /**
     * Phase 1: Divide the huge file into 64 small bucket files on disk.
     */
    public void divideFile(String sourceFilePath) throws IOException {
        File dir = new File(BUCKET_DIR);
        if (!dir.exists()) dir.mkdirs();

        // Open 64 file writers
        BufferedWriter[] writers = new BufferedWriter[NUM_BUCKETS];
        for (int i = 0; i < NUM_BUCKETS; i++) {
            writers[i] = new BufferedWriter(new FileWriter(BUCKET_DIR + "bucket_" + i + ".txt"));
        }

        try (BufferedReader br = new BufferedReader(new FileReader(sourceFilePath))) {
            String line;
            while ((line = br.readLine()) != null) {
                line = line.trim();
                if (line.isEmpty()) continue;

                long number = Long.parseUnsignedLong(line);
                
                // Determine which bucket this number falls into
                int bucketIndex = (int) (number / BUCKET_SIZE);
                writers[bucketIndex].write(line);
                writers[bucketIndex].newLine();
            }
        } finally {
            // Clean up and close all file handles
            for (BufferedWriter bw : writers) {
                if (bw != null) bw.close();
            }
        }
    }

    /**
     * Phase 2: Conquer. Only load the specific bucket into memory to find the number.
     */
    public boolean exists(long targetNumber) throws IOException {
        // Find which file the number WOULD be in
        int bucketIndex = (int) (targetNumber / BUCKET_SIZE);
        File bucketFile = new File(BUCKET_DIR + "bucket_" + bucketIndex + ".txt");

        if (!bucketFile.exists()) {
            return false; // The entire range of this bucket wasn't present in the source data
        }

        // Since the data is split by 64, this single bucket easily fits in a small memory space
        Set<Long> memoryBuffer = new HashSet<>();
        try (BufferedReader br = new BufferedReader(new FileReader(bucketFile))) {
            String line;
            while ((line = br.readLine()) != null) {
                memoryBuffer.add(Long.parseUnsignedLong(line.trim()));
            }
        }

        // Instantly check memory for the target
        return memoryBuffer.contains(targetNumber);
    }
}
```


## Method solution 2: The Bitmap Method (Optimized for Unsigned Integers)

To bypass Java's 2GB array index limit, we split the 512MB bitmap into two BitSet instances: one for the lower half of the unsigned range (0 to 2^31 - 1) and one for the upper half (2^31 to 2^32 - 1).

We parse the numbers using Long.parseUnsignedLong() to safely process values greater than Integer.MAX_VALUE.
```
import java.io.BufferedReader;
import java.io.FileReader;
import java.io.IOException;
import java.util.BitSet;

public class UnsignedBitmapSearch {

    // 2^31 represents the split point for signed vs unsigned int ranges in Java
    private static final long RANGE_SPLIT = 1L << 31; 

    // Two BitSets, each handling 2 Billion bits (~256MB each, 512MB total)
    private final BitSet lowerHalf = new BitSet(Integer.MAX_VALUE);
    private final BitSet upperHalf = new BitSet(Integer.MAX_VALUE);

    /**
     * Reads the large dataset file and populates the two BitSets.
     */
    public void loadData(String filePath) throws IOException {
        try (BufferedReader br = new BufferedReader(new FileReader(filePath))) {
            String line;
            while ((line = br.readLine()) != null) {
                line = line.trim();
                if (line.isEmpty()) continue;

                // Treat the string as an unsigned 32-bit integer, converting to a 64-bit long safely
                long number = Long.parseUnsignedLong(line);
                add(number);
            }
        }
    }

    /**
     * Maps the unsigned long to the correct BitSet bucket and index.
     */
    public void add(long number) {
        if (number < RANGE_SPLIT) {
            lowerHalf.set((int) number);
        } else {
            // Subtract the offset to map the upper range back to a 0-indexed int
            upperHalf.set((int) (number - RANGE_SPLIT));
        }
    }

    /**
     * Checks if a target unsigned number exists in the database in O(1) time.
     */
    public boolean exists(long targetNumber) {
        if (targetNumber < RANGE_SPLIT) {
            return lowerHalf.get((int) targetNumber);
        } else {
            return upperHalf.get((int) (targetNumber - RANGE_SPLIT));
        }
    }
}
```
