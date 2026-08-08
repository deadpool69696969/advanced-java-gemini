# Characteristics of Microservices

> Translated from the article [Microservices](https://martinfowler.com/articles/microservices.html) on [Martin Fowler's](https://martinfowler.com/) website. This is a rather long article and requires a bit of patience to read.<br> Due to my own limitations, please feel free to point out any inaccuracies or inappropriate translations. Thank you.

Over the past few years, the term "microservices architecture" has emerged to describe a specific style of designing software applications as suites of independently deployable services. While there is no precise definition of this architectural style, certain common characteristics do prevail, such as organization around business capabilities, automated deployment, intelligence in the endpoints, and decentralized control of languages and data.

"Microservices"—yet another buzzword in the crowded streets of software architecture. While our natural inclination might be to cast a cynical glance at it, this term describes a software system style that is becoming increasingly attractive. Over the past few years, we have seen many projects use this style, and the results so far have been positive enough that it has become the default style for building enterprise applications for many of our colleagues at ThoughtWorks. Unfortunately, however, there is not much information out there outlining what the microservice style is and how to implement it.

In short, the microservices architectural style [1] is an approach to developing a single application as a suite of small services, each running in its own process and communicating with lightweight mechanisms, often an HTTP resource API. These services are built around business capabilities and are independently deployable by fully automated deployment machinery. There is a bare minimum of centralized management of these services, which may be written in different programming languages and use different data storage technologies.

To start explaining the microservice style, it is useful to compare it with the monolithic style: a monolithic application is built as a single unit. Enterprise applications are typically built in three parts: a client-side user interface (consisting of HTML pages and JavaScript running in a browser on the user's machine), a database (consisting of many tables, typically managed in a relational database management system), and a server-side application. The server-side application handles HTTP requests, executes some business logic, retrieves and updates data from the database, and selects and populates HTML views to be sent to the browser. This server-side application is a monolith—a logical executable [2]. Any changes to the system involve building and deploying a new version of the server-side application.

This monolithic server is a natural way to build such systems. All the logic handling a request runs in a single process, allowing you to use the basic features of a language to divide the application into classes, functions, and namespaces. You can run and test the application on a developer's laptop, and use deployment pipelines to ensure that changes are properly tested and deployed to production environments. You can horizontally scale the monolith by running many instances behind a load balancer.

Monolithic applications can be successful, but increasingly people feel frustrated with them—especially as more applications are deployed to the cloud. Change cycles are tied together—a change to a small part of the application requires rebuilding and deploying the entire monolith. Over time it's hard to keep a good modular structure, and it's particularly hard to keep changes that ought only affect a single module within that module. Scaling the application means scaling the entire application rather than just the parts that require more resources.

![sketch](./images/sketch.png)

These frustrations have spawned the microservices architectural style: building applications as suites of services. Aside from the fact that services are independently deployable and scalable, each service also provides a firm module boundary, even allowing for different services to be written in different programming languages. They can also be managed by different teams.

We do not think the microservice style is novel or innovative, with roots tracing back at least to Unix design principles. But we do believe that not enough people consider microservices architecture, and that many software developments would be better if it were used.

## Characteristics of a Microservices Architecture

While one cannot say that the microservice architectural style has a formal definition, we can try to describe some of the common characteristics that we see in architectures that bear this tag. As with any definition outlining common characteristics, not every microservice architecture will exhibit all of these characteristics, but we do expect most microservices architectures to exhibit most of them. While our authors have been active members of this rather loose community, our intention is simply to describe what we both see in our own work and in the work of teams we know about. In particular, we are not laying down some sort of definition.

### Componentization via Services

As long as we have been in the software industry, we've wanted to build systems by plugging together components, much as we see things built in the physical world. During the past few decades we've seen great progress with common software libraries for most language platforms.

When talking about components, we hit the perennial definition puzzle: what is a component? Our definition is that a component is a unit of software that is independently replaceable and upgradeable.

Microservices architectures use libraries too, but their primary way of dividing up their software into components is by breaking down into services. We define libraries as components that are linked to a program and called using in-memory function calls, whereas services are out-of-process components that communicate via a mechanism such as a web service request or remote procedure call. (This is distinct from the concept of service objects in many object-oriented programs [3].)

A primary reason for using services as components (rather than libraries) is that services are independently deployable. If you have an application [4] that consists of a single process with multiple libraries, a change to any single component requires rebuilding and deploying the entire application. If you can break an application into multiple services, then a single service change only results in reopening and deploying that service. Of course, this isn't absolute; changes to some service interfaces may result in coordinated changes across multiple services, but the aim of a good microservice architecture is to minimize this coordination through cohesive service boundaries and evolution mechanisms for service protocols.

Another consequence of using services as components is more explicit component interfaces. Most languages do not have a good mechanism for defining explicitly published interfaces; instead, they rely on documentation and discipline to prevent clients from breaking a component's encapsulation, leading to overly tight coupling between components. By using explicit remote call mechanisms, services make it easier to avoid this.

Using services in this way does have downsides. Remote calls are more expensive than in-process calls, and remote APIs need to be coarser-grained, which can often be harder to use. If you need to change the allocation of responsibilities between components, moving behavior across process boundaries is harder to do.

As an approximation, we can map services to running processes, but that's only an approximation. A service might comprise multiple processes that are always developed and deployed together, such as an application process and a database used only by that service.

### Organization Around Business Capabilities

When you split a large application into parts, management often focuses on the technology tier, leading to UI teams, server-side logic teams, and database teams. When teams are separated in this way, even simple changes can lead to cross-team project approvals, time, and budgets. A smart team will optimize around this, taking the path of least resistance—just forcing logic into whatever application they have access to. In short, logic pops up everywhere. This is an example of Conway's Law [5].

> Any organization that designs a system (defined broadly) will produce a design whose structure is a copy of the organization's communication structure.<br> — Melvin Conway, 1967

![conways-law](./images/conways-law.png)

Microservices take a different approach, splitting services around business capability. These services widen software implementation across the business domain, including user interface, persistent storage, and any external collaborations. Consequently, the teams are cross-functional, including all the skills required for development: user experience, database, and project management.

![PreferFunctionalStaffOrganization](./images/PreferFunctionalStaffOrganization.png)

One company organized in this way is [www.comparethemarket.com](http://www.comparethemarket.com/). Cross-functional teams build and operate each product, with products split into many independent services communicating via a message bus.

Large monolithic applications can also be modularized around business capabilities, although that is not common. Certainly, we urge large teams building monolithic systems to decompose themselves along business lines. The main problem we see here is that they tend to be organized around too many contexts. If a monolith spans module boundaries, it is hard for individual members of the team to hold it in their short-term memory. Furthermore, we see modular lines requiring a lot of rules to enforce. The much more explicit separation required by service components makes it easier to keep team boundaries clear.

### Products Not Projects

Most application development efforts that we see use a *project* model: where the aim is to deliver some piece of software which is then considered completed. Once completed, the software is handed over to a maintenance organization, and the project team that built it is disbanded.

Microservices proponents tend to avoid this model, preferring instead that teams own products for their full lifetime. A common touchstone for this is Amazon's notion of [“you build, you run it”](https://queue.acm.org/detail.cfm?id=1142065), where a development team takes full responsibility for the software in production. This puts developers in daily contact with how their software behaves in production and increases contact with their users, as they have to take at least some support burden.

The product mentality is tied closely to business capabilities. Rather than thinking of the software as a set of features to be completed, there is an ongoing focus on how the software helps its users enhance their business capabilities.

There is no reason why this approach cannot be used with a single application, but the smaller granularity of services makes it easier to build personal relationships between service developers and users.

### Smart Endpoints and Dumb Pipes

When building communication between different processes, we've seen many products and approaches that emphasize putting a significant amount of smart features into the communication mechanism itself. A great example of this is the Enterprise Service Bus (ESB), where ESB products often include sophisticated tools for routing, choreographing, transforming, and applying business rules to messages.

The microservice community tends to lean towards another approach: smart endpoints and dumb pipes. Applications built from microservices aim to be as decoupled and as cohesive as possible—they own their own domain logic and act more like filters in the classic UNIX sense—receiving a request, applying appropriate logic, and producing a response. These are choreographed using simple REST-style protocols rather than complex protocols such as WS-Choreography or BPEL or orchestration through centralized tools.

The two protocols most commonly used are HTTP request-response with resource APIs and lightweight messaging [8]. The best way to describe the first protocol is

> Be of the web, not just behind the web.<br> — [Ian Robinson](http://www.amazon.com/gp/product/0596805829?ie=UTF8&tag=martinfowlerc-20&linkCode=as2&camp=1789&creative=9325&creativeASIN=0596805829)

The rules and protocols used by microservice teams are precisely those of (and to a large extent, UNIX) the World Wide Web. Resources commonly used from a developer and operations perspective can be easily cached.

The second common approach is passing messages over a lightweight message bus. The infrastructure chosen is typically dumb (acting simply as a message router)—simple implementations like RabbitMQ or ZeroMQ merely provide a reliable asynchronous exchange fabric—with intelligence residing still in the endpoints that produce and consume the many messages, i.e., the services.

In a monolith, the components are executing in-process and communicating via method or function calls. The biggest issue in turning a monolith into microservices is changing the communication pattern. A naive translation from in-memory method calls to RPC leads to chatty communications and poor performance. Instead, you need to replace fine-grained communication with coarse-grained communication.

### Decentralized Governance

One of the consequences of centralized governance is the tendency to standardize on a single technology platform. Experience shows that this approach is constricting—not every problem is a nail and not every problem is a hammer. We prefer to use the right tool for the job, and it's uncommon for a monolithic application to take advantage of the best of breed languages.

When you split a monolith's components into services, you have a choice of options when building each service. Want to use Node.js to build a simple reporting page? Go ahead. Want to implement a particularly gnarly near-real-time component in C++? Great. Want to use a different style of database better suited to the read-data for a component? We have the technology to rebuild it.

Of course, just because you can do something doesn't mean you should—but partitioning the system this way means you have the choice.

Teams building microservices also prefer a different approach to standards. Rather than paper-based standards written by a group, they prefer the idea of producing useful tools that other developers can use to solve similar problems they face. These tools are often harvested from implementations and shared with the broader group, often using an internal open-source model. Now that git and github have become the de facto choice of version control systems, internal open-source practices are becoming much more common.

Netflix is a great example of a company that follows this philosophy. In particular, they share useful and market-tested code in the form of libraries, which encourages other developers to solve similar problems in a similar way, while still leaving the door open to different approaches. Shared libraries tend to focus on common concerns like data storage, inter-process communication, and the infrastructure automation we discuss next.

Governance is notably lacking in appeal for the microservice community. This is not to say that the community doesn't value service contracts. Quite the contrary, since they have more contracts. It's just that they are looking for different ways to manage these contracts. Patterns like [Tolerant Reader](https://martinfowler.com/bliki/TolerantReader.html) and [Consumer-Driven Contracts](https://martinfowler.com/articles/consumerDrivenContracts.html) are commonly used in microservices. These assist service contracts in evolving independently. Executing consumer-driven contracts as part of the build increases confidence and gives faster feedback on whether a service is working. Indeed, we know of a team in Australia that uses the consumer-driven contract pattern to drive the building of new business. They define the contract for a service using simple tools. This becomes part of the automated build even before code is written for the new service. Services are only created to satisfy the contract—an elegant way to avoid the "YAGNI" [9] trap when building new software. Techniques and tools growing around this limit the need for central contract management by reducing ad-hoc coupling between services.

Perhaps the ultimate expression of decentralized governance is Amazon's well-cited build it/run it ethos. Teams are responsible for every aspect of the software they build, including 24x7 operations. This level of responsibility is definitely non-standard, but we are seeing an increasing number of companies putting development teams on the hook for operations. Netflix is another company adopting this philosophy [11]. Being woken up by a pager at 3 am is a powerful incentive to write quality code. This is a far cry from traditional centralized governance models.

### Decentralized Data Management

Decentralization of data management takes many different forms. At the most abstract level, it means that the world conceptual model will differ between systems. Integrating a large enterprise is a common problem where a sales view of a customer will be different from a support view. Some things in the sales view of a customer might not appear in the support view. They may well have different attributes and (worse) common attributes that have subtle semantic differences.

This problem is common between applications, but can also occur within applications, particularly when they are split into separate components. A useful mental model is the [Bounded Context](http://martinfowler.com/bliki/BoundedContext.html) notion from [Domain-Driven Design](https://www.amazon.com/gp/product/0321125215?ie=UTF8&tag=martinfowlerc-20&linkCode=as2&camp=1789&creative=9325&creativeASIN=0321125215) (DDD). DDD divides a complex domain into multiple bounded contexts and maps out the relationships between them. This process is useful for both monolithic and microservice architectures, but there is a natural correlation between services and context boundaries, with boundaries helping to clarify and reinforce separation, as described in the business capability section.

Along with decentralizing conceptual decisions, microservices also decentralize data storage decisions. While monolithic applications prefer a single logical database for persistent storage, enterprises often tend towards a single database shared by a series of applications—decisions driven by vendor licensing commercial models. Microservices prefer each service to manage its own database, either different instances of the same database technology, or entirely different database systems—what we call [Polyglot Persistence](https://martinfowler.com/bliki/PolyglotPersistence.html). You can use polyglot persistence in a monolithic application, but it appears more commonly in microservices.

![decentralised-data](./images/decentralised-data.png)

Decentralizing responsibility for data across microservices has implications for managing updates. The common approach to handling updates is to use transactions to guarantee consistency when updating multiple resources. This approach is commonly used in monoliths.

Using transactions like this helps consistency, but creates significant temporal coupling, which is problematic when spanning multiple services. Distributed transactions are notoriously difficult to implement, so microservices architectures emphasize [transaction-free collaboration between services](http://www.eaipatterns.com/ramblings/18_starbucks.html), with an explicit recognition that consistency may only be eventual consistency and that problems are handled using compensating operations.

Choosing to manage inconsistency this way is a new challenge for many development teams, but it often matches business practice. Typically businesses tolerate a certain amount of inconsistency in order to be responsive, while having some sort of reversion process to deal with errors. The trade-off is worth it as long as the cost of fixing errors is less than the cost of lost business through tighter consistency.

### Infrastructure Automation

Infrastructure automation technology has evolved tremendously over the past few years—notably the evolution of cloud and AWS has reduced the operational complexity of building, deploying, and operating microservices.

Many products or systems built using microservices are built by teams with extensive experience in continuous delivery and continuous integration. Teams building software this way make heavy use of infrastructure automation techniques, as shown in the build pipeline below.

![basic-pipeline](./images/basic-pipeline.png)

Since this is not an article on continuous delivery, we will focus here on a couple of key characteristics of continuous delivery. We want as much confidence as possible that our software is working, so we run a lot of **automated testing**. Promoting software up the pipeline means **automated deployment** of the software into each new environment.

A monolithic application can happily be built, tested, and pushed through these environments. It turns out that once you've invested in automated production for a monolith, deploying more applications doesn't seem quite so scary. Remember that one of the goals of continuous delivery is to make "deploy" a non-event, so whether it's one application or three, as long as deploying remains a non-event, there's nothing to worry about [12].

Another area where we see teams making heavy use of infrastructure automation is in managing microservices in production. Compared to our assertion above—that as long as deployment is boring there isn't much difference between monoliths and microservices—the operating environment for each deployment can vary wildly.

![micro-deployment](./images/micro-deployment.png)

### Design for Failure

A consequence of using services as components is that applications need to be designed so that they can tolerate the failure of services. Any service call could fail because the supplier is unavailable, and the client must respond to this as gracefully as possible. This is a disadvantage compared to monolithic design as it introduces extra complexity to handle it. The consequence is that microservice teams constantly reflect on how service failures affect the user experience. Netflix's [Simian Army](https://github.com/Netflix/SimianArmy) actively induces failures of services and even data centers during the work day, testing the application's resilience and monitoring capabilities.

Such automated testing in production is enough to make most operations teams shiver like a dog passing peach stones. This is not to say that you cannot build advanced monitoring systems into monolithic architectures—it's just that in our experience it's uncommon in monoliths.

Since services can fail at any time, it's crucial to be able to detect failures quickly and, if possible, automatically restore service. Microservices applications place a heavy emphasis on real-time monitoring of the application, checking architectural elements (such as how many requests/sec the database is getting) and business-relevant metrics (such as how many orders/minute are coming in). Semantic monitoring can provide an early warning system of problems that trigger the development team to follow up and investigate.

This is particularly important for a microservices architecture because microservices favor choreography and event-sourcing, which leads to emergent behavior. While many authorities are positive about the value of emergent behavior, the fact is that "emergent behavior" can sometimes be a bad thing. Monitoring is vital to spot bad emergent behavior quickly and fix it.

Monolithic systems can implement transparent monitoring just like microservices—and indeed they should. The difference is that you need to be able to tell when a service running in a different process has dropped out. Such transparency is less useful for libraries in the same process.

Microservices teams expect to see sophisticated monitoring and logging setups for each service, such as dashboards showing up/down status along with a range of operational and business metrics. Detailed information about circuit breaker status, current throughput, and latencies are other examples that we frequently encounter in our work.

### Evolutionary Design

Microservice practitioners typically have backgrounds in evolutionary design and view service decomposition as a further tool to help developers control change in applications without slowing down change velocity. Change control does not necessarily mean less change—with the right attitude and tools, you can make frequent, rapid, and well-controlled changes to software.

Whenever you try to decompose a software system into components, you are faced with the decision of how to split it—what are the principles by which we decide to split up an application? The crucial property of a component is the notion of independent replacement and upgradeability [13]—meaning we look for points where we can imagine rewriting a component without impacting its collaborators. Indeed, many microservices groups take this further by explicitly expecting many services to be throwaway rather than evolve for the long term.

The Guardian website is a great example of an application that was designed and built as a monolith, but has evolved in a microservices direction. The original monolith remains the core of the website, but they prefer to add new functionality by building microservice APIs. This approach is particularly handy for features that are essentially temporary, such as specialized pages to handle sports events. This part of the website can be thrown together quickly using rapid-development languages, and dropped as soon as the event is over. We've seen similar approaches in financial institutions, adding new services for market opportunities and dropping them a few months or even weeks later.

This emphasis on replaceability is a special case of a more general principle of modular design: driving modularity by coupling change patterns [14]. People are willing to put things that change together into the same module. Systems that change rarely should be in different services from systems that are currently experiencing a lot of churn. If you find yourself repeatedly changing two services, that's a hint that they should be merged.

Putting components into services adds opportunities for finer-grained release planning. With a monolith, any change requires building and deploying the entire application. With microservices, you only need to redeploy the service(s) you modified. This can simplify and speed up the release process. The downside is that you have to worry about a change in one service breaking its consumers. Traditional integration approaches try to solve this using versioning, but the preference in the microservices world is to use versioning only as a last resort. We can avoid a lot of versioning by designing services to be as tolerant as possible to changes on their suppliers.

## Are Microservices the Future?

Our primary aim in writing this article is to explain the major ideas and principles of microservices. By taking the time to do this, we clearly think that the microservices architectural style is an important idea—one that is worth serious consideration when building enterprise systems. We have built several systems this way recently and are aware of other teams who share this style.

We are aware of the pioneers who pioneered this architectural style in one form or another, including Amazon, Netflix, The Guardian, UK Government Digital Service, realestate.com.au, Forward, and comparethemarket.com. The 2013 tech conferences were full of examples of companies moving to what could be classified as microservices, including Travis CI. Furthermore, there are many organizations that have long been doing what we would call microservices without using the name. (Often this gets labeled as SOA—though as we've said, SOA has many contradictory forms [15].)

However, despite these positive experiences, we are not yet certain that microservices are the future direction of software architecture. While our experience so far has been positive compared to monoliths, we realize that not enough time has passed for us to make a full and complete judgment.

Often the true effect of architectural decisions only becomes apparent some years after the decision is made. We have seen projects started by good teams with strong desires for modularity, only to end up building a monolithic architecture that rots over a few years. Many people believe that microservices make this rot less likely because service boundaries are explicit and hard to muck about with. However, until we've seen a variety of systems that have been in development long enough, we can't truly evaluate how microservices architectures mature.

There are good reasons to suspect that microservices might struggle to mature. The success of any work on componentization depends on how well the software matches the components. Figuring out where the boundaries of a component ought to be is hard work. Evolutionary design acknowledges the difficulty of getting boundaries right, so it focuses on making boundaries easy to refactor. But when components become services communicating remotely, refactoring is much harder than when making method calls between software libraries within a single process. Moving code across service boundaries is difficult. Any changes to interfaces require coordination across participants. Layers of backward compatibility need to be added. Testing becomes more complex.

Another issue is that if components cannot be cleanly composed into a system, you are merely shifting complexity from inside the components to the connections between them. The consequence is not just moving complexity, but moving it to boundaries that are less explicit and harder to control. When looking inside a small, simple component, it's easy to feel things have gotten better, while ignoring the messy wiring between services.

Finally, there is the factor of team skills. New technology tends to be adopted by stronger teams. A technique that is more effective for a stronger team doesn't necessarily work for a less skilled team. We've seen plenty of examples of less skilled teams building messy monolithic architectures; what happens when you introduce microservices to such a team? That takes time to observe. A bad team will always build a bad system—under those circumstances, it's hard to tell whether microservices reduce mess or make things worse.

A sensible argument we hear is that you shouldn't start with a microservices architecture, but start with a monolith, keep it modular, and break it out into microservices when the monolith becomes a problem. (This advice is not ideal, as good in-process interfaces are usually not good service interfaces.)

So we write this with cautious optimism. We have seen enough of the microservices style so far to think it is a path worth walking down. We can't be sure where we'll end up, but one of the challenges of software development is that you can only make decisions based on the imperfect information you have at the time.

## Footnotes

1: The term "microservice" was discussed at a workshop of software architects near Venice in May, 2011 to describe what the participants saw as a common architectural style that many of them had been recently exploring. In May 2012, the same group decided on "microservices" as the most appropriate name. James presented some of these ideas as a case study in March 2012 at 33rd Degree in Krakow in [Microservices - Java, the Unix Way](http://2012.33degree.org/talk/show/67) as did Fred George [about the same time](http://www.slideshare.net/fredgeorge/micro-service-architecure). Adrian Cockcroft at Netflix, describing this approach as "fine grained SOA" was pioneering the style at web scale as were many of the others mentioned in this article - Joe Walnes, Dan North, Evan Botcher and Graham Tackley.

2: The term monolith has been in use by the Unix community for some time. It appears in [The Art of Unix Programming](https://www.amazon.com/gp/product/B003U2T5BA?ie=UTF8&tag=martinfowlerc-20&linkCode=as2&camp=1789&creative=9325&creativeASIN=B003U2T5BA) to describe systems that get too big.

3: Many object-oriented designers, including ourselves, use the term service object in the [Domain-Driven Design](https://www.amazon.com/gp/product/0321125215?ie=UTF8&tag=martinfowlerc-20&linkCode=as2&camp=1789&creative=9325&creativeASIN=0321125215) sense for an object that carries out a significant process that isn't tied to an entity. This is a different concept to how we're using "service" in this article. Sadly the term service has both meanings and we have to live with the polyseme.

4: We consider [an application to be a social construction](https://martinfowler.com/bliki/ApplicationBoundary.html) that binds together a code base, group of functionality, and body of funding.

5: The original paper can be found on Melvyn Conway's website [here](http://www.melconway.com/Home/Committees_Paper.html).

6: We can't resist mentioning Jim Webber's statement that ESB stands for ["Egregious Spaghetti Box"](http://www.infoq.com/presentations/soa-without-esb).

7: Netflix makes the link explicit - until recently referring to their architectural style as fine-grained SOA.

8: At extremes of scale, organisations often move to binary protocols - [protobufs](https://code.google.com/p/protobuf/) for example. Systems using these still exhibit the characteristic of smart endpoints, dumb pipes - and trade off transparency for scale. Most web properties and certainly the vast majority of enterprises don't need to make this tradeoff - transparency can be a big win.

9: "YAGNI" or "You Aren't Going To Need It" is an [XP principle](http://c2.com/cgi/wiki?YouArentGonnaNeedIt) and exhortation to not add features until you know you need them.

10: It's a little disingenuous of us to claim that monoliths are single language - in order to build systems on todays web, you probably need to know JavaScript and XHTML, CSS, your server side language of choice, SQL and an ORM dialect. Hardly single language, but you know what we mean.

11: Adrian Cockcroft specifically mentions "developer self-service" and "Developers run what they wrote"(sic) in [this excellent presentation](http://www.slideshare.net/adrianco/flowcon-added-to-for-cmg-keynote-talk-on-how-speed-wins-and-how-netflix-is-doing-continuous-delivery) delivered at Flowcon in November, 2013.

12: We are being a little disingenuous here. Obviously deploying more services, in more complex topologies is more difficult than deploying a single monolith. Fortunately, patterns reduce this complexity - investment in tooling is still a must though.

13: In fact, Dan North refers to this style as *Replaceable Component Architecture* rather than microservices. Since this seems to talk to a subset of the characteristics we prefer the latter.

14: Kent Beck highlights this as one his design principles in [Implementation Patterns](https://www.amazon.com/gp/product/0321413091?ie=UTF8&tag=martinfowlerc-20&linkCode=as2&camp=1789&creative=9325&creativeASIN=0321413091).

15: And SOA is hardly the root of this history. I remember people saying "we've been doing this for years" when the SOA term appeared at the beginning of the century. One argument was that this style sees its roots as the way COBOL programs communicated via data files in the earliest days of enterprise computing. In another direction, one could argue that microservices are the same thing as the Erlang programming model, but applied to an enterprise application context.