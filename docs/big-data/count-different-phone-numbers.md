# How to count the number of different phone numbers?
## Problem Description
Given a file containing phone numbers, each number being 8 digits, count the number of distinct phone numbers.

## Solution Approach
This problem is essentially about solving for duplicate data . For this type of problem, the bitmap method is generally the first thing to consider.

For this problem, an 8-digit phone number can represent 10<sup>8</sup> numbers , or 100 million. If we use one bit to represent each number, then a total of 100 million bits are needed, occupying approximately 12MB of memory.

**The approach is as follows **:

Allocate a bitmap array of length 100 million, initialized to 0. Then iterate through all phone numbers, setting the corresponding bit in the bitmap to 1. After iteration, if a bit is 1, it means the phone number exists in the file; otherwise, it does not. The number of bits with a value of 1 represents the number of distinct phone numbers.

## Method Summary
When solving data duplication problems, remember to consider the bitmap method.

```
import java.io.BufferedReader;
import java.io.FileReader;
import java.io.IOException;
import java.util.BitSet;

public class UniquePhoneCounter {

    // 10^8 represents the upper bound for any 8-digit number (00000000 to 99999999)
    private static final int MAX_PHONE_NUMBERS = 100_000_000;

    public static void main(String[] args) {
        String filePath = "phone_numbers.txt"; // Path to your file containing 8-digit numbers
        
        try {
            int uniqueCount = countDistinctPhoneNumbers(filePath);
            System.out.println("Total distinct phone numbers: " + uniqueCount);
        } catch (IOException e) {
            System.err.println("Error reading the file: " + e.getMessage());
        }
    }

    /**
     * Reads a file of 8-digit phone numbers and returns the count of unique numbers.
     */
    public static int countDistinctPhoneNumbers(String filePath) throws IOException {
        // Automatically allocates enough bits. 100M bits ~ 11.92 MB
        BitSet bitmap = new BitSet(MAX_PHONE_NUMBERS);

        try (BufferedReader br = new BufferedReader(new FileReader(filePath))) {
            String line;
            while ((line = br.readLine()) != null) {
                // Trim whitespace to avoid parsing issues
                line = line.trim();
                if (line.isEmpty()) {
                    continue;
                }

                try {
                    // Convert the 8-digit string directly to an integer index
                    int phoneNumber = Integer.parseInt(line);
                    
                    // Set the bit at the index corresponding to the phone number to 'true' (1)
                    bitmap.set(phoneNumber);
                } catch (NumberFormatException e) {
                    // Handles malformed lines gracefully (e.g., headers or non-numeric strings)
                    System.err.println("Skipping invalid line: " + line);
                }
            }
        }

        // bitSet.cardinality() returns the total number of bits set to true (1)
        return bitmap.cardinality();
    }
}
```
why it works:
Index:  0 1 2 3 4 5 6 7 ... 35 ... 63
Bit:   [0|0|0|0|0|0|0|0|...| 1 |...|0]  <- This entire block is just ONE 'long' element
