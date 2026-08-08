# Choosing a Microservice Deployment Strategy

## Introduction

Deploying a monolithic application means running multiple copies of a large application, typically providing a certain number ($N$) of servers (physical or virtual) running a certain number ($M$) of application instances. Deploying a monolithic application is not necessarily straightforward, but it is certainly simpler than deploying a microservice application.

A microservice application consists of hundreds of services, which can be written in different programming languages and frameworks. Each service is essentially a standalone application with its own deployment, resource, scaling, and monitoring requirements. For example, a specific number of service instances can be run based on the service's demands. Additionally, each instance must have its own CPU, memory, and I/O resources. Despite the complexity, the greater challenge is that service deployment must be fast, reliable, and cost-effective.

There are several microservice deployment patterns. Let us first discuss the "Multiple Service Instances per Host" pattern.

## Multiple Service Instances per Host Pattern

One approach to deploying microservices is the Multiple Service Instances per Host pattern. When using this pattern, you provision a set of physical or virtual machines, with each machine running multiple service instances. In many cases, this is the traditional application deployment method. Each service instance runs on one or more well-known ports of the host, and the host can be treated somewhat like a "pet."

The following diagram illustrates this architecture:

![deployment-strategy-1](./images/deployment-strategy-1.png)

This pattern has a few parameters. One parameter defines how many processes constitute each service instance. For example, you might deploy a Java service instance as a web application on an Apache Tomcat Server. A Node.js service instance, however, might consist of a parent process and several child processes.

Another parameter defines how many service instances run within the same process group. For instance, you can run multiple Java web applications on the same Apache Tomcat Server, or multiple OSGi bundle instances within the same OSGi container.

The Multiple Service Instances per Host pattern comes with both advantages and disadvantages. The primary advantage is efficient resource utilization. Multiple service instances share the server and operating system. If a process group runs multiple service instances, efficiency is even higher—for example, multiple web applications sharing the same Apache Tomcat Server and JVM.

Another advantage is that deploying service instances is very fast. You simply copy the service to the host and start it. If the service is written in Java, you only need to copy a JAR or WAR file. For other languages like Node.js or Ruby, you copy the source code. This means network overhead is very low.

Because there is minimal overhead, services start up quickly. If a service is a self-contained process, it just needs to be started; otherwise, if it is a service instance running within a containerized process group, it needs to be dynamically deployed into the container or the container must be restarted.

Despite these advantages, the Multiple Service Instances per Host pattern also has drawbacks. One major drawback is that there is little to no isolation between service instances, unless each service instance runs as an independent process. If you want to accurately monitor the resource usage of each service instance, you cannot strictly limit the resource consumption per instance. Consequently, a poorly written service instance could potentially consume all the memory or CPU of the host.

There is no isolation for multiple service instances within the same process. For example, all instances might share the same JVM heap. A buggy service instance can easily compromise other instances running in the same process, and it may even become impossible to monitor the exact resources used by each individual service instance.

Another serious issue is that the operations (Ops) team must know the detailed steps for how each service is deployed. Services can be written in different languages and frameworks, meaning the development team will have many handover and coordination items with the ops team. This added complexity increases the likelihood of human error during deployment.

As we can see, although familiar, the Multiple Service Instances per Host pattern has severe drawbacks. Let us now examine whether there are other ways to deploy microservices that avoid these problems.

## Single Service Instance per Host Pattern

Another way to deploy microservices is the Single Service Instance per Host pattern. When using this pattern, each service instance runs on its own dedicated host. There are two different implementation approaches: Single Virtual Machine per Instance and Single Container per Instance.

### Single Virtual Machine per Instance Pattern

When using the Single Virtual Machine per Instance pattern, you typically package the service into a virtual machine image, such as an Amazon EC2 AMI. Each service instance is a VM (e.g., an EC2 instance) booted from this image. The following diagram illustrates this architecture:

![deployment-strategy-2](./images/deployment-strategy-2.png)

Netflix uses this architecture to deploy its video streaming service. Netflix uses Aminator to package each service into an EC2 AMI. Each running service instance is an EC2 instance.

There are many tools available for building your own VMs. You can configure a Continuous Integration (CI) service (such as Jenkins) to invoke Aminator to package services into EC2 AMIs. Packer.io is another great alternative for automated VM image creation. Unlike Aminator, it supports a wide range of virtualization technologies, including EC2, DigitalOcean, VirtualBox, and VMware.

Boxfuse takes an innovative approach to creating VM images that overcomes certain limitations. Boxfuse packages Java applications into minimal VM images that are created rapidly, boot quickly, and are more secure because they expose fewer service interfaces.

CloudNative offers a SaaS application called Bakery for creating EC2 AMIs. Once a microservice architecture passes testing, developers can configure their CI server to trigger Bakery. Bakery then packages the service into an AMI. Using a SaaS application like Bakery means teams do not have to waste time setting up their own AMI creation pipelines.

The Single Virtual Machine per Instance pattern has numerous advantages. The primary benefit of VMs is that each service instance runs completely isolated, with its own dedicated CPU and memory that cannot be hijacked by other services.

Another advantage is that you can leverage mature cloud infrastructures, such as those provided by AWS, which offer useful built-in features like load balancing and scalability.

Additionally, the service implementation technology is self-contained. Once a service is packaged into a VM, it becomes a black box. The VM's management API becomes the service deployment API, making deployment a very simple and reliable process.

The Single Virtual Machine per Instance pattern also has its disadvantages. One drawback is low resource utilization efficiency. Each service instance consumes an entire VM's worth of resources, including the operating system. Furthermore, in a typical public IaaS environment, VM resources are standardized, which can lead to underutilization.

Moreover, public IaaS providers charge per VM regardless of how busy the virtual machine is. While AWS offers auto-scaling features, it lacks rapid responsiveness to sudden application demands, forcing users to over-provision VMs and thereby increasing deployment costs.

Another disadvantage is that deploying new versions of a service is slower. VM images take longer to create due to their size, and similarly, VM initialization takes longer because the operating system takes time to boot. However, this is not always the case; some lightweight VMs, such as those created using Boxfuse, boot quite rapidly.

A third drawback is that the operations team has to handle a significant amount of heavy lifting and customization work. Unless you use tools like Boxfuse to help alleviate the burden of creating and managing VMs, it can consume a large amount of time on tasks unrelated to core business logic.

Let us now look at another microservice deployment method that retains the benefits of VMs while being much more lightweight.

## Single Container per Instance Pattern

When using this pattern, each service instance runs in its own container. A container is a virtualization mechanism operating at the operating system level. A container contains a set of processes running in a sandbox. From the perspective of the processes, they have their own namespaces and root file system; you can limit a container's memory and CPU resources. Some containers also feature I/O limits. Examples of container technologies include Docker and Solaris Zones.

The following diagram illustrates this pattern:

![deployment-strategy-3](./images/deployment-strategy-3.png)

Using this pattern requires packaging the service into a container image. A container image is a file system that includes the libraries and application code required to run the service. Some container images consist of a complete Linux root file system, while others are lightweight. For example, to deploy a Java service, you need to create a container image containing the Java runtime environment, perhaps an Apache Tomcat server, and the compiled Java application.

Once the service is packaged into a container image, you start a number of containers. Typically, multiple containers run on a single physical or virtual machine, and you may need a cluster management system (such as Kubernetes or Marathon) to manage them. The cluster management system treats hosts as a resource pool and decides which host to schedule a container onto based on the container's resource requirements.

The Single Container per Instance pattern has both advantages and disadvantages. The advantages of containers are very similar to those of VMs: service instances are completely isolated, and it is easy to monitor the resources consumed by each container. Much like VMs, containers use isolation technology to deploy services. Container management APIs can also double as service management APIs.

However, unlike VMs, containers are a lightweight technology. Container images are quick to create—for instance, on a laptop, packaging a Spring Boot application into a container image takes only about 5 seconds. Because they do not require an OS boot sequence, containers also start up very quickly. As soon as the container starts, the underlying service is running.

There are also some disadvantages to using containerization. Although container architecture is evolving rapidly, it is still not as mature as VM architecture. Furthermore, because containers share the host OS kernel, they are not as secure as virtual machines.

Additionally, container technology imposes significant customization and management overhead for container images. Unless you use managed services like Google Container Engine or Amazon EC2 Container Service (ECS), you will find yourself needing to manage both the container infrastructure and the underlying VM infrastructure simultaneously.

Third, containers are frequently deployed on architectures billed by the VM, which naturally increases infrastructure costs as workloads scale.

Interestingly, the distinction between containers and VMs is becoming increasingly blurred. As mentioned earlier, Boxfuse VMs start up and are created very rapidly, and technologies like Clear Container are aimed at creating lightweight VMs. Unikernel technologies have also drawn significant industry attention, and Docker recently acquired Unikernel.

Beyond these, serverless deployment technologies eliminate the shortcomings of the aforementioned container and VM technologies, attracting growing interest. Let us examine them next.

## Serverless Deployment

AWS Lambda is an example of serverless deployment technology, supporting Java, Node.js, and Python services. To deploy a service, you simply package it into a ZIP file and upload it to AWS Lambda. You provide metadata, including the name of the function (an event handler) that processes service requests. AWS Lambda automatically scales up enough microservices to handle incoming requests, yet you are billed strictly based on execution time and the amount of memory consumed. Of course, the devil is in the details, and AWS Lambda has its limitations. However, the prospect of not having to worry about servers, virtual machines, or container management aspects whatsoever is undeniably appealing.

Lambda functions are stateless services. They are typically invoked in response to AWS service events. For example, uploading an image to an S3 bucket can trigger a Lambda function, which can then insert an entry into a DynamoDB table, publish a message to a Kinesis stream, or trigger an image processing workflow. Lambda functions can also be invoked via third-party web services.

There are four ways to invoke a Lambda function:

-   **Directly**, using a web service request.
-   **Automatically**, responding to events generated by services such as AWS S3, DynamoDB, Kinesis, or Simple Email Service (SES).
-   **Automatically**, handling HTTP requests issued by application clients via the AWS API Gateway.
-   **On a schedule**, responding to cron-like triggers—much like a traditional cron job.

As we can see, AWS Lambda is a very convenient way to deploy microservices. The request-based pricing model means users only pay for the exact compute time required to handle their business traffic; moreover, because there is no need to understand or manage the underlying infrastructure, users can focus entirely on developing their applications.

However, there are still notable limitations. It should not be used to deploy long-running services, such as consuming messages forwarded from a third-party message broker. Requests must complete within 300 seconds, and services must be stateless because AWS Lambda theoretically spins up a separate instance for every request. Furthermore, you must use a supported programming language, and the service must start up quickly; otherwise, it will be terminated due to a timeout.

Deploying microservice applications remains a challenge. Systems comprise hundreds or thousands of services written in various languages and frameworks. Each service acts as a mini-application with its own unique deployment, resource, scaling, and monitoring requirements. Several microservice deployment patterns exist, including Single VM per Instance and Single Container per Instance. Another viable alternative is AWS Lambda, a serverless approach.