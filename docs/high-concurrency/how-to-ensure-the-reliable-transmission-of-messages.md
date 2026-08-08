# How to Ensure Reliable Message Transmission?

## Interview Question

How do you ensure reliable message transmission? Alternatively, how do you handle the problem of message loss?

## Interviewer's Psychological Analysis

This is a given. There is a fundamental principle when using an MQ: **data must neither be duplicated nor lost**. 

"No duplication" refers to the aforementioned [issues of repeated consumption and idempotency](./how-to-ensure-that-messages-are-not-repeatedly-consumed.md). "No loss" means that data must not be dropped. You must consider this problem carefully.

If you are using an MQ to transmit critical messages, such as billing or deduction events, you must ensure that **billing messages are never lost** during transmission through the MQ.

## Interview Analysis

Data loss can occur at the producer, the MQ, or the consumer. Let's analyze this separately for RabbitMQ and Kafka.

### RabbitMQ

![rabbitmq-message-lose](./images/rabbitmq-message-lose.png)

#### Producer Loses Data

When the producer sends data to RabbitMQ, the data might be lost halfway due to network issues or other reasons.

At this point, you can choose to use the transaction feature provided by RabbitMQ. Before **sending data**, the producer enables the RabbitMQ transaction via `channel.txSelect()`, and then sends the message. If the message is not successfully received by RabbitMQ, the producer will receive an exception error, allowing it to roll back the transaction using `channel.txRollback()` and retry sending the message. If the message is received, the transaction can be committed via `channel.txCommit()`.

```java
try {
    // Create a connection via the factory
    connection = factory.newConnection();
    // Get a channel
    channel = connection.createChannel();
    // Enable transaction
    channel.txSelect();

    // Send the message here
    channel.basicPublish(exchange, routingKey, MessageProperties.PERSISTENT_TEXT_PLAIN, msg.getBytes());

    // Simulate an exception
    int result = 1 / 0;

    // Commit transaction
    channel.txCommit();
} catch (IOException | TimeoutException e) {
    // Catch exception and roll back transaction
    channel.txRollback();
}
```

However, the problem with RabbitMQ's transaction mechanism (which is synchronous) is that **throughput drops drastically because it is extremely performance-intensive**.

Therefore, generally speaking, if you want to ensure that messages written to RabbitMQ are not lost, you can enable the `confirm` mode. After enabling the `confirm` mode on the producer side, every message you write is assigned a unique ID. Once the message is written to RabbitMQ, RabbitMQ will send back an `ack` message telling you that the message is OK. If RabbitMQ fails to process the message, it will invoke your `nack` interface callback, telling you that message reception failed, and you can then retry. Additionally, you can combine this mechanism with in-memory tracking of each message ID's state; if no callback is received for a message after a certain period, you can resend it.

The biggest difference between the transaction mechanism and the `confirm` mechanism is that **the transaction mechanism is synchronous**—after submitting a transaction, you will be **blocked** there. In contrast, **the `confirm` mechanism is asynchronous**—after sending a message, you can immediately send the next one, and once RabbitMQ receives that message, it will asynchronously callback an interface to notify you that the message has been received.

Hence, the `confirm` mechanism is generally used on the producer side to **prevent data loss**.

> A channel that is already in transaction mode cannot be set to confirm mode; that is, these two modes cannot coexist.

There are 3 ways for clients to implement producer `confirm`:

1. **Normal confirm mode**: After sending each message, call the `waitForConfirms()` method and wait for the server-side confirmation. If the server returns `false` or fails to return within a certain period, the client can resend the message.

```java
channel.basicPublish(ConfirmConfig.exchangeName, ConfirmConfig.routingKey, MessageProperties.PERSISTENT_TEXT_PLAIN, ConfirmConfig.msg_10B.getBytes());
if (!channel.waitForConfirms()) {
    // Message sending failed
    // ...
}
```

2. **Batch confirm mode**: After sending a batch of messages, call the `waitForConfirms()` method and wait for the server-side confirmation.

```java
channel.confirmSelect();
for (int i = 0; i < batchCount; ++i) {
    channel.basicPublish(ConfirmConfig.exchangeName, ConfirmConfig.routingKey, MessageProperties.PERSISTENT_TEXT_PLAIN, ConfirmConfig.msg_10B.getBytes());
}
if (!channel.waitForConfirms()) {
    // Message sending failed
    // ...
}
```

3. **Asynchronous confirm mode**: Provide a callback method. After the server confirms one or more messages, the client will have this method invoked via a callback.

```java
SortedSet<Long> confirmSet = Collections.synchronizedSortedSet(new TreeSet<Long>());
channel.confirmSelect();
channel.addConfirmListener(new ConfirmListener() {
    public void handleAck(long deliveryTag, boolean multiple) throws IOException {
        if (multiple) {
            confirmSet.headSet(deliveryTag + 1).clear();
        } else {
            confirmSet.remove(deliveryTag);
        }
    }

    public void handleNack(long deliveryTag, boolean multiple) throws IOException {
        System.out.println("Nack, SeqNo: " + deliveryTag + ", multiple: " + multiple);
        if (multiple) {
            confirmSet.headSet(deliveryTag + 1).clear();
        } else {
            confirmSet.remove(deliveryTag);
        }
    }
});

while (true) {
    long nextSeqNo = channel.getNextPublishSeqNo();
    channel.basicPublish(ConfirmConfig.exchangeName, ConfirmConfig.routingKey, MessageProperties.PERSISTENT_TEXT_PLAIN, ConfirmConfig.msg_10B.getBytes());
    confirmSet.add(nextSeqNo);
}
```

#### RabbitMQ Loses Data

This refers to RabbitMQ itself losing data. To prevent this, you must **enable RabbitMQ's persistence feature**. Once messages are written, they are persisted to disk. Even if RabbitMQ itself crashes, **it will automatically read the previously stored data upon recovery**, and generally, data will not be lost. The only extremely rare exception is if RabbitMQ crashes before it has time to persist the data to disk, which **may lead to a small amount of data loss**, but this probability is quite low.

Setting up persistence requires **two steps**:

- Set the queue to be durable when creating it. This ensures that RabbitMQ persists the queue's metadata, but it does not yet persist the messages inside the queue.
- Second, set the message's `deliveryMode` to 2 when sending the message. This marks the message as persistent, causing RabbitMQ to persist the message to disk.

Both persistence settings must be applied simultaneously. Even if RabbitMQ crashes and restarts, it will recover the queue and the data within the queue from disk.

Note that even if you enable the persistence mechanism in RabbitMQ, there is still a scenario where a message is written to RabbitMQ but crashes before it can be flushed to disk, resulting in the loss of a small amount of data in memory.

Therefore, persistence can be combined with the producer-side `confirm` mechanism. An `ack` is only sent to the producer after the message has been persisted to disk. Thus, even if RabbitMQ crashes and data is lost before disk persistence occurs, the producer will not receive the `ack` and can safely resend the message.

#### Consumer Loses Data

If RabbitMQ loses data on the consumer side, it is primarily because **you just consumed the message, haven't processed it yet, and the process crashes**, such as during a restart. This is awkward because RabbitMQ assumes you have already consumed it, and the data is lost.

To solve this, you must use the `ack` mechanism provided by RabbitMQ. Simply put, you must disable RabbitMQ's automatic `ack` (which can be done via an API call) and manually trigger an `ack` in your code only after you have successfully processed the message. If you haven't finished processing, you don't send the `ack`. RabbitMQ will then realize you haven't finished, and it will reassign the consumption task to another consumer. Thus, the message is not lost.

> To ensure that messages reliably reach consumers from the queue, RabbitMQ provides a message acknowledgment mechanism. When declaring a queue, consumers can specify the `noAck` parameter. When `noAck=false`, RabbitMQ waits for the consumer to explicitly send back an `ack` signal before removing the message from memory (and disk, if it is a persistent message). Otherwise, once a message is consumed by a consumer, RabbitMQ immediately deletes it from the queue.

![rabbitmq-message-lose-solution](./images/rabbitmq-message-lose-solution.png)

### Kafka

#### Consumer Loses Data

The only scenario that can cause a consumer to lose data is if you consume the message, and the consumer side **automatically commits the offset**, making Kafka think you have already processed the message, when in reality you have just started processing it and your process crashes. At this point, the message is lost.

Isn't this similar to RabbitMQ? Since everyone knows Kafka automatically commits offsets, you just need to **disable automatic offset commitment** and manually commit the offset only after processing is complete to ensure data is not lost. However, this may still **result in duplicate consumption**—for example, if you just finished processing but haven't yet committed the offset when your process crashes, it will certainly be consumed once more. You just need to handle idempotency on your end.

A problem encountered in our production environment was that our Kafka consumers would write data into an in-memory queue for buffering upon consumption. Sometimes, right after writing the message to the in-memory queue, the consumer would automatically commit the offset. If we restarted the system at that exact moment, the data sitting in the in-memory queue that hadn't been processed yet would be lost.

#### Kafka Loses Data

A common scenario here is when a Kafka broker goes down and triggers a new partition leader election. Imagine if other followers still have some un-synchronized data at that moment, and the leader dies. Once a follower is elected as the new leader, some data will be missing, resulting in data loss.

We have also encountered this in our production environment: a Kafka leader machine went down, and after switching a follower to become the leader, we found that data had been lost.

Therefore, it is generally required to configure at least the following 4 parameters:

- Set the `replication.factor` parameter for the topic: This value must be greater than 1, requiring each partition to have at least 2 replicas.
- Set the `min.insync.replicas` parameter on the Kafka server side: This value must be greater than 1, requiring a leader to perceive that at least one follower is still in contact and has not fallen behind, ensuring that if the leader dies, a follower is available.
- Set `acks=all` on the producer side: This requires every piece of data to be **written to all replicas before it is considered a successful write**.
- Set `retries=MAX` on the producer side (a very, very large value, meaning infinite retries): This **requires that once a write fails, it retries indefinitely** and blocks there.

Our production environment is configured according to the above requirements. With this configuration, at least on the Kafka broker side, data loss is prevented when the broker hosting the leader fails and a leader switch occurs.

#### Will the Producer Lose Data?

If `acks=all` is set according to the strategy above, data will definitely not be lost. The requirement is that a write is only considered successful after the leader receives the message and all followers have synchronized it. If this condition is not met, the producer will automatically and continuously retry an infinite number of times.

### RocketMQ

#### Scenarios for Message Loss

1. The producer may lose messages when sending them to the MQ.
2. The MQ may lose messages when writing them to the hard drive after receiving them.
3. The hard drive may fail and lose messages after they have been written to disk.
4. The consumer may lose messages when consuming from the MQ.
5. The entire MQ node may crash and lose messages.

#### How to Ensure No Loss When the Producer Sends Messages?

To solve the problem of message loss during sending, you can use RocketMQ's built-in **transactional messaging** mechanism.

Principle of transactional messaging: First, the producer sends a **half message** (an encapsulation of the original message), which is invisible to consumers. The MQ returns the message reception status via the ACK mechanism. The producer executes the local transaction and returns a status to the MQ (such as `Commit`, `RollBack`, etc.). If it is `Commit`, the MQ pushes the message downstream; if it is `RollBack`, the message is discarded. If the status is `UnKnow`, the MQ will query the local transaction status after a period of time (by default, it queries up to 15 times). If it remains `UnKnow`, the message is discarded.

Why send a half message first? The purpose is to check whether the MQ is functioning properly and if the service is healthy.

#### How to Ensure No Loss When MQ Writes Messages to Disk Upon Receipt?

To bypass caching during data persistence and switch to synchronous disk flushing (sync flush), you need to modify the Broker configuration file and change `flushDiskType` to the `SYNC_FLUSH` strategy (the default is `ASYNC_FLUSH` asynchronous flush). Once a synchronous flush returns success, it is guaranteed that the message has been persisted to disk.

#### How to Ensure No Loss If the Hard Drive Fails After Messages Are Written to Disk?

To prevent data loss caused by disk damage, RocketMQ adopts a master-slave architecture with clustered deployment. Data in the Leader has backups stored across multiple Followers, preventing a single point of failure from causing data loss.

What if the Master node goes down? When the Master node goes down, DLedger comes into play:
- Takes over the MQ's `commitLog`.
- Elects a slave node.
- Handles file replication (`uncommitted` state; once a majority of slave nodes receive it, it changes to `committed`).

#### How to Ensure No Loss When Consumers Consume from MQ?

1. If consumption fails due to network issues, a retry mechanism can be triggered (by default, each message is retried 16 times).
2. If multi-threaded asynchronous consumption fails, the MQ might consider it successfully consumed while the business logic has actually not persisted the message. The solution is to follow the official MQ recommendation: execute the local transaction first before returning the success status.

#### How to Ensure No Loss If the Entire MQ Node Crashes?

In such extreme cases, messages can be temporarily stored locally upon sending failure—for instance, placed into a cache—and a separate thread can be started to scan the cached messages and retry sending them.