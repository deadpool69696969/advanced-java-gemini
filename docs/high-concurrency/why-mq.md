# Why Use Message Queues?

## Interview Questions

- Why use message queues?
- What are the pros and cons of message queues?
- What are the differences between Kafka, ActiveMQ, RabbitMQ, and RocketMQ, and what scenarios are they suitable for?

## Interviewer Psychology Analysis

Actually, the interviewer mainly wants to figure out:

- **First**, do you know why message queues are being used in your system?

    Many candidates claim they use Redis and MQ in their projects, but they actually don't know why they need them. To put it bluntly, they use them just for the sake of using them, or it was part of someone else's architecture, and they have never thought about it from start to finish.

    Candidates who have never questioned their own architecture are certainly those who fail to think critically in their daily work. Interviewers usually have a very poor impression of such candidates because they worry that once you join the team, you will just mechanically perform mindless tasks without thinking for yourself.

- **Second**, since you use a message queue, do you know the pros and cons of using it?

    If you haven't considered this, and you blindly introduce an MQ into the system, what happens when something goes wrong later? Do you just slip away and leave a mess (technical debt) for the company? If a candidate fails to consider the potential drawbacks and risks of introducing a technology, the interviewer will view them as a "landmine planter." The biggest fear is that you plant a bunch of landmines over the course of a year, jump ship, and leave the company with endless future troubles.

- **Third**, since you are using an MQ (perhaps a specific one), did you do any research at the time?

    You shouldn't just blindly make a subjective choice based on personal preference and use a random MQ like Kafka, without ever researching the mainstream MQs in the industry and understanding the pros and cons of each. **No MQ is absolutely good or bad**; it all depends on the scenario, **leveraging its strengths and avoiding its weaknesses**.

    If a candidate who doesn't consider technological selection is recruited into a team, and the leader assigns them a task to design a system, the technologies they use might not have been evaluated for suitability, which once again leaves behind hidden technical debt.

## Interview Question Breakdown

### Why Use Message Queues

This is essentially asking about the use cases for message queues, what your specific project scenario is, and how you apply message queues in that scenario.

When an interviewer asks you this question, the **expected answer** is that your company had a specific **business scenario**, this scenario presented a certain technical challenge, and without an MQ it would have been very troublesome, but introducing an MQ brought you many benefits.

Let's first talk about the common use cases for message queues. There are many scenarios, but the three most core ones are: **Decoupling**, **Asynchronous Processing**, and **Traffic Shaping (Load Leveling)**.

#### Decoupling

Consider this scenario: System A sends data to Systems B, C, and D via interface calls. What if System E also needs this data? What if System D no longer needs it? The owner of System A is on the verge of a breakdown...

![mq-1](./images/mq-1.png)

In this scenario, System A is tightly coupled with various messy systems. System A generates a piece of critical data, and many systems require System A to send this data over. System A has to constantly worry: what if Systems B, C, D, and E go down? Should it resend the data? Should it persist the messages? This is enough to turn your hair gray!

If an MQ is used, System A generates a piece of data and sends it to the MQ. Whichever system needs the data can consume it directly from the MQ. If a new system needs the data, it simply consumes it from the MQ; if a certain system no longer needs the data, it just unsubscribes from the MQ messages. As a result, System A doesn't need to worry about who to send data to, doesn't need to maintain that code, and doesn't need to care whether the other party succeeds, fails, or times out.

![mq-2](./images/mq-2.png)

**Summary**: Through an MQ and a Pub/Sub (Publish-Subscribe) messaging model, System A is completely decoupled from other systems.

**Interview Tips**: You need to consider whether there are similar scenarios in the systems you are responsible for—such as a system or module calling multiple other systems or modules, resulting in complex inter-calls and difficult maintenance. However, these calls actually do not require synchronous interface invocation. If you can use an MQ to asynchronously decouple them, you should evaluate whether you can apply an MQ for system decoupling in your project. Reflect this decoupling usage of MQ in your resume.

#### Asynchronous Processing

Let's look at another scenario: System A receives a request, and needs to write to its local database as well as to the databases of Systems B, C, and D. Writing to its local database takes 3ms, while writing to Systems B, C, and D takes 300ms, 450ms, and 200ms respectively. The total request latency is $3 + 300 + 450 + 200 = 953\text{ms}$, which is close to 1 second. The user feels that whatever operation they are performing is excruciatingly slow. Waiting 1 second for a request triggered via a browser is almost unacceptable.

![mq-3](./images/mq-3.png)

In general internet enterprises, direct user operations are expected to complete within 200ms so that they are virtually imperceptible to the user.

If **an MQ is used**, System A continuously sends 3 messages to the MQ queue, which takes say 5ms. The total duration from System A receiving a request to returning a response to the user is $3 + 5 = 8\text{ms}$. To the user, it feels like clicking a button and getting an instant response 8ms later—fantastic! The website is so well-made and fast!

![mq-4](./images/mq-4.png)

#### Traffic Shaping (Load Leveling)

Every day from 0:00 to 12:00, System A is calm, with a concurrent request rate of only 50 requests per second. However, every time between 12:00 and 13:00, the concurrent request rate suddenly surges to over 5,000 requests per second. Since the system interacts directly with MySQL, a massive influx of requests hits MySQL, executing approximately 5,000 SQL queries per second.

A typical MySQL setup can handle at most around 2,000 requests per second. If hit with 5,000 requests per second, it might crash MySQL directly, bringing down the system and leaving users unable to use it.

However, once the peak hour passes and afternoon arrives, it becomes a low-traffic period. With perhaps 10,000 users operating on the website simultaneously, the request rate drops to about 50 requests per second, putting virtually zero pressure on the entire system.

![mq-5](./images/mq-5.png)

If an MQ is used, 5,000 requests per second are written to the MQ, while System A processes at most 2,000 requests per second because MySQL can only handle a maximum of 2,000 per second. System A slowly pulls requests from the MQ at a rate of 2,000 requests per second, staying within its maximum processing capacity. As a result, even during peak hours, System A will never crash. With 5,000 requests entering the MQ per second and 2,000 requests leaving it, this results in hundreds of thousands or even millions of requests being backlogged in the MQ during the noon peak hour (lasting 1 hour).

![mq-6](./images/mq-6.png)

This brief backlog during peak hours is completely fine because once the peak hour passes, only 50 requests enter the MQ per second, while System A continues processing at a steady rate of 2,000 requests per second. Therefore, as soon as the peak period passes, System A quickly clears the backlogged messages.

### What Are the Pros and Cons of Message Queues?

The advantages have already been mentioned above: **they bring corresponding benefits in special scenarios**, namely **decoupling**, **asynchronous processing**, and **traffic shaping**.

The disadvantages are as follows:

- Reduced System Availability

    The more external dependencies a system introduces, the easier it is to break. Originally, System A just called the interfaces of Systems B, C, and D, and all four systems were running fine without issues. You just had to go and add an MQ into the mix. What happens if the MQ goes down? If the MQ goes down, the entire system collapses, and you're done for! To learn how to ensure high availability of message queues, you can [click here](./how-to-ensure-high-availability-of-message-queues.md).

- Increased System Complexity

    By forcefully injecting an MQ, how do you [ensure that messages are not consumed repeatedly](./how-to-ensure-that-messages-are-not-repeatedly-consumed.md)? How do you [handle message loss scenarios](./how-to-ensure-the-reliable-transmission-of-messages.md)? How do you guarantee the order of message delivery? It's a massive headache with a mountain of problems causing endless distress.

- Consistency Issues

    System A finishes processing and immediately returns success, making everyone think the request succeeded. However, the problem is: what if Systems B, C, and D process the request, but while Systems B and D successfully write to their databases, System C fails to write to its database? Now your data is inconsistent.

    Therefore, a message queue is actually a very complex architecture. Introducing it brings many benefits, but you also have to implement various extra technical solutions and architectures to mitigate the drawbacks it brings. Once you're done, you'll realize—oh mother of god—the system complexity has increased by an order of magnitude, perhaps 10 times more complex. But when push comes to shove, you still have to use it.

### What Are the Pros and Cons of Kafka, ActiveMQ, RabbitMQ, and RocketMQ?

| Feature | ActiveMQ | RabbitMQ | RocketMQ | Kafka |
| :--- | :--- | :--- | :--- | :--- |
| **Single-Node Throughput** | Tens of thousands, one order of magnitude lower than RocketMQ and Kafka | Same as ActiveMQ | 100,000-level, supports high throughput | 100,000-level, high throughput; typically used in big data ecosystems for real-time data computing, log collection, and similar scenarios |
| **Impact of Topic Count on Throughput** | | | Topics can reach hundreds/thousands with only a minor drop in throughput. This is a major advantage of RocketMQ; under the same hardware, it can support a large number of topics. | When the number of topics ranges from dozens to hundreds, throughput drops significantly. Under the same hardware, Kafka tries to keep the number of topics low; supporting large-scale topics requires adding more machine resources. |
| **Latency** | Millisecond level | Microsecond level, a major feature of RabbitMQ, lowest latency | Millisecond level | Latency within the millisecond level |
| **Availability** | High, achieves high availability based on master-slave architecture | Same as ActiveMQ | Extremely high, distributed architecture | Extremely high, distributed, multiple replicas per data item; a few crashed machines will not cause data loss or unavailability |
| **Message Reliability** | Low probability of data loss | Basically no loss | Can achieve 0 data loss with optimized parameter configuration | Same as RocketMQ |
| **Feature Support** | Extremely comprehensive features in the MQ domain | Developed in Erlang, strong concurrency capability, excellent performance, very low latency | Relatively comprehensive MQ features, distributed, good scalability | Relatively simple features, mainly supports basic MQ features; heavily used in big data real-time computing and log collection scenarios |

In summary, after various comparisons, here are the recommendations:

When general business systems need to introduce an MQ, everyone used ActiveMQ early on. However, it is indeed rarely used nowadays; it hasn't been validated in large-scale high-throughput scenarios, and the community is not very active. Therefore, everyone should probably skip it—I personally do not recommend using it.

Later, people started using RabbitMQ, but the Erlang language indeed prevents a large number of Java engineers from deeply studying and mastering it. For companies, it remains largely out of control, though it is open source, relatively stable in support, and has high community activity.

However, an increasing number of companies are now adopting RocketMQ. It is indeed very good, given that it originates from Alibaba, though there is a risk of the community suddenly dying out (currently RocketMQ has been donated to [Apache](https://github.com/apache/rocketmq), but GitHub activity isn't actually that high). If your company has absolute confidence in its technical strength, RocketMQ is recommended; otherwise, go back and honestly use RabbitMQ, which has an active open-source community that definitely won't die out.

Therefore, **small and medium-sized enterprises** with moderate technical strength and non-extreme technical challenges will find RabbitMQ to be a great choice. **Large enterprises** with strong infrastructure R&D capabilities will find RocketMQ to be an excellent choice.

For real-time computing and log collection scenarios in the **big data domain**, Kafka is the industry standard and an absolute go-to. Its community activity is extremely high, it will definitely not fade away, and it is practically the de facto standard in this field worldwide.