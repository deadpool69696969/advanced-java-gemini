# Designing a Dubbo-like RPC Framework

## Interview Question

How would you design an RPC framework similar to Dubbo from scratch?

## Interviewer Intent

Designing an RPC framework tests two key dimensions:

- Depth of understanding regarding core RPC framework internals.
- End-to-end system design skills and architectural reasoning.

## Deep Dive & Analysis

When faced with this question, structure your response by mapping out fundamental building blocks modeled after frameworks like Dubbo:

1. **Service Registration & Discovery**: Services register metadata with a central Service Registry (e.g., Apache ZooKeeper). Service consumers query the registry to discover available provider addresses.
2. **Dynamic Proxies**: Client-side invocations use dynamic proxies (e.g., Javassist or ByteBuddy) to abstract remote network calls behind standard interface method calls.
3. **Load Balancing**: When multiple service instances exist, client-side load balancing algorithms (such as Round Robin or Random) select a target node.
4. **Network Transport & Serialization**: The client initiates non-blocking I/O requests over Netty, serializing method arguments using binary serialization protocols (such as Hessian2, Protobuf, or Kryo).
5. **Server Invocations**: The server listens on configured ports via Netty, deserializes incoming request payloads, dispatches them to local implementation instances via dynamic proxies or reflection, and returns execution results.

This structured breakdown demonstrates a fundamental architectural understanding of distributed RPC frameworks.
