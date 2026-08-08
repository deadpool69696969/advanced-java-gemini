# Principles of ES Data Writing

## Interview Question

What is the underlying mechanism of how Elasticsearch (ES) writes data? How does ES query data? Could you briefly introduce the underlying Lucene? Are you familiar with inverted indexes?

## Interviewer's Psychological Analysis

When asking this, the interviewer essentially wants to gauge whether you understand the fundamental principles of ES. After all, using ES ultimately boils down to writing and searching data. If you don't know what ES is doing under the hood when you trigger a write or search request, then... well, that's problematic.

To you, ES is basically a black box; what else can you actually do? The only thing you can do is invoke ES APIs to read and write data. If something goes wrong and you are completely clueless, what else can anyone expect from you?

## Breakdown of the Interview Question

### ES Write Data Process

-   The client sends a request to a selected node, which acts as the `coordinating node`.
-   The `coordinating node` **routes** the document and forwards the request to the corresponding node holding the `primary shard`.
-   The `primary shard` on the actual node processes the request and then synchronizes the data to the `replica node(s)`.
-   Once the `coordinating node` confirms that the `primary node` and all `replica nodes` have completed the operation, it returns a response to the client.

![es-write](./images/es-write.png)

### ES Read Data Process

Data can be queried via `doc id`. A hash is performed on the `doc id` to determine which shard it was originally assigned to, and the query is executed against that specific shard.

-   The client sends a request to **any** node, which then acts as the `coordinate node`.
-   The `coordinate node` performs hash routing on the `doc id` and forwards the request to the corresponding node. At this point, a `round-robin` **random polling algorithm** is used to randomly select either the `primary shard` or one of its replicas, achieving load balancing for the read request.
-   The node receiving the request returns the document to the `coordinate node`.
-   The `coordinate node` returns the document to the client.

### ES Search Data Process

The most powerful feature of ES is full-text search. For example, suppose you have three pieces of data:

```
java is so fun
java is hard to learn
j2ee is super cool
```

If you search using the keyword `java`, you want to retrieve the `documents` containing `java`. ES will return: `java is so fun` and `java is hard to learn`.

-   The client sends a request to a `coordinate node`.
-   The coordinating node forwards the search request to the `primary shard` or `replica shard` of **all** shards (either is fine).
-   Query phase: Each shard returns its own search results (essentially a set of `doc ids`) to the coordinating node. The coordinating node then performs data merging, sorting, pagination, and other operations to produce the final results.
-   Fetch phase: Next, the coordinating node uses the `doc ids` to **fetch the actual** `document` data from each respective node, and finally returns it to the client.

> Write requests go to the primary shard and are then synchronized to all replica shards; read requests can be served by either the primary shard or replica shards using a round-robin load-balancing algorithm.

### Underlying Principles of Data Writing

![es-write-detail](./images/es-write-detail.png)

Data is first written to the memory buffer, where it is not yet searchable; simultaneously, the data is written to the translog (transaction log) file.

When the buffer is nearly full, or after a certain time interval, the data in the memory buffer is `refresh`ed into a new `segment file`. However, the data does not go directly to the disk `segment file` at this stage; instead, it first enters the `os cache`. This process is known as a `refresh`.

Every 1 second, ES writes the data from the buffer into a **new** `segment file`. A **new disk file** (`segment file`) is generated every second, storing the data written to the buffer over the past 1 second.

Naturally, if the buffer contains no data at this point, the refresh operation is skipped. If there is data in the buffer, a refresh operation is executed by default every 1 second, flushing the data into a new segment file.

In operating systems, disk files always interact with something called the `os cache` (operating system cache). Before data is physically written to disk files, it first enters the `os cache`, which is a memory cache at the operating system level. As soon as the data from the `buffer` is flushed into the `os cache` via a refresh operation, it becomes searchable.

Why is ES described as **near real-time**? `NRT` stands for `near real-time`. By default, a refresh occurs every 1 second, which is why ES is near real-time—written data can only be seen after 1 second. You can also trigger a refresh **manually** via the ES `restful api` or `java api`, forcing the data in the buffer to be flushed into the `os cache` so that it becomes searchable immediately. Once data is flushed into the `os cache`, the buffer is cleared since its retention is no longer necessary, and a copy of the data has already been persisted to disk within the translog.

Repeating the above steps, new data continuously flows into the buffer and translog, and `buffer` data is repeatedly written into a succession of `segment files`. Every time a `refresh` completes, the buffer is cleared while the translog is retained. As this process continues, the translog grows larger and larger. When the translog reaches a certain size, a `commit` operation is triggered.

The first step of the commit operation is to `refresh` the existing data in the buffer into the `os cache` and clear the buffer. Next, a `commit point` is written to a disk file, which identifies all the `segment files` associated with this `commit point`. At the same time, an `fsync` is forcefully executed to flush all current data in the `os cache` down to the disk files. Finally, the existing translog file is **cleared**, a new translog is initialized, and the commit operation is complete.

This commit operation is called a `flush`. A `flush` is automatically executed by default every 30 minutes, but if the translog grows too large, it will also trigger a `flush`. The flush operation corresponds to the entire commit process. We can also manually trigger a flush via the ES API, forcing an `fsync` of the data in the os cache directly to disk.

What is the purpose of the translog file? Before you execute a commit operation, data either resides in the buffer or in the os cache. Both the buffer and the os cache are volatile memory; if the machine crashes, all data in memory is lost instantly. Therefore, it is necessary to write the operations corresponding to the data into a dedicated log file called the `translog`. If the machine crashes and restarts, ES will automatically read the data from the translog file and recover it back into the memory buffer and os cache.

The translog itself is also written to the `os cache` first, and flushed to disk by default every 5 seconds. Consequently, under default conditions, up to 5 seconds of data may reside solely in the buffer or the translog's os cache. If the machine crashes during this window, 5 seconds of data will be **lost**. However, this yields significantly better performance, trading at most 5 seconds of potential data loss. Alternatively, the translog can be configured to force an immediate `fsync` to disk on every write operation, though this will severely degrade performance.

-   `index.translog.sync_interval` controls how often the translog is fsynced to disk, with a minimum value of 100ms;
-   `index.translog.durability` determines whether the translog is refreshed every 5 seconds or fsynced on every request. This parameter accepts 2 values: `request` (fsync is executed on every request; ES waits for the translog to be fsynced to disk before returning success) and `async` (the default value, where the translog is fsynced every 5 seconds).

If the interviewer hasn't explicitly asked you about ES data loss, you can actually seize this moment to show off your expertise. You can explain that ES is firstly near real-time (data is searchable 1 second after writing), but it is also potentially prone to data loss. Up to 5 seconds of data may reside in the buffer, translog os cache, or segment file os cache rather than on disk. If a crash occurs at that moment, it will result in the **loss of 5 seconds of data**.

**To summarize**: Data is first written to the memory buffer, and then refreshed to the os cache every 1s. Once in the os cache, the data becomes searchable (which is why there is a 1-second delay between writing data to ES and being able to search it). Every 5s, data is flushed to the translog file (so if the machine crashes and memory data is wiped out, at most 5s of data is lost). When the translog grows beyond a certain threshold, or by default every 30 minutes, a commit operation is triggered, flushing all buffered data into disk `segment files`.

> Once data is written to a `segment file`, the inverted index is built simultaneously.

### Underlying Principles of Delete/Update Operations

For a delete operation, a `.del` file is generated during a commit, marking a specific document as having a `deleted` status. During a search, this `.del` file is referenced to determine whether a given document has been deleted.

For an update operation, the original document is marked with a `deleted` status, and a new document is written alongside it.

Every time the buffer is refreshed, a `segment file` is produced. Consequently, by default, one `segment file` is generated every second, causing the number of `segment files` to accumulate rapidly. To combat this, periodic merges are executed. During each merge, multiple `segment files` are consolidated into a single one. Simultaneously, documents marked as `deleted` are **physically removed**, and the new merged `segment file` is written to disk. A new `commit point` is then written to reference all the new `segment files`, the new `segment files` are opened for searching, and the old `segment files` are deleted.

### Underlying Lucene

Put simply, Lucene is a JAR package containing encapsulated algorithm code for building various inverted indexes. When developing in Java, we import the Lucene JAR and build our application on top of Lucene's APIs.

Through Lucene, we can index existing data, and Lucene will organize the indexed data structures for us on the local disk.

### Inverted Index

In search engines, every document has a corresponding document ID, and the content of a document is represented as a collection of keywords. For example, after tokenizing Document 1, 20 keywords are extracted, with each keyword recording the frequency and positions of its occurrence within the document.

Thus, an inverted index is a **mapping from keywords to document IDs**, where each keyword corresponds to a series of documents in which that keyword appears.

Let's look at an example.

Consider the following documents:

| DocId | Doc |
| ----- | --- |
| 1     | Father of Google Maps jumps to Facebook |
| 2     | Father of Google Maps joins Facebook |
| 3     | Google Maps founder Lars leaves Google to join Facebook |
| 4     | Departure of Google Maps father to Facebook related to Wave project cancellation |
| 5     | Father of Google Maps Lars joins social network Facebook |

After tokenizing the documents, we obtain the following **inverted index**:

| WordId | Word | DocIds |
| ------ | -------- | ------------- |
| 1      | Google | 1, 2, 3, 4, 5 |
| 2      | Maps | 1, 2, 3, 4, 5 |
| 3      | Father | 1, 2, 4, 5 |
| 4      | Jump | 1, 4 |
| 5      | Facebook | 1, 2, 3, 4, 5 |
| 6      | Join | 2, 3, 5 |
| 7      | Founder | 3 |
| 8      | Lars | 3, 5 |
| 9      | Leave | 3 |
| 10     | Cancel | 4 |
| ..     | .. | .. |

Additionally, practical inverted indexes can record more information, such as document frequency data, which indicates how many documents in the document collection contain a specific word.

Armed with an inverted index, a search engine can easily respond to user queries. For instance, when a user enters the query `Facebook`, the search system looks up the inverted index and extracts the documents containing this word; these documents form the search results presented to the user.

Two important details about inverted indexes should be noted:

-   All terms in an inverted index correspond to one or more documents;
-   The terms in an inverted index are **sorted in ascending order by dictionary (lexicographical) order**.

> The example above is merely a simplified illustration and does not strictly follow alphabetical/lexicographical order.