# System Decomposition and Service Architecture

## Interview Question

Why decompose a monolithic system? How should you approach system decomposition? Is Dubbo mandatory after splitting a system?

## Interviewer Intent

System decomposition is the entry point to distributed systems. Modern enterprise engineering expects developers to understand why and how monoliths are decomposed into services.

## Deep Dive & Analysis

### Why Decompose a System?

In a monolithic architecture with hundreds of thousands of lines of code and dozens of developers committing to a single repository, several issues emerge:

- **Merge Conflicts & Coordination**: Continuous code conflicts and complex merge resolution slow development velocity.
- **Coupling & Regression Risk**: Changes by one engineer can break downstream dependencies, requiring extensive regression testing.
- **Monolithic Deployment Risk**: Deploying massive monolithic builds carries high operational risk and requires full-system checks for every release.

### Benefits of Service Decomposition

Decomposing a monolith into microservices allows teams to take ownership of individual domain services:

- **Autonomous Teams**: Teams independently build, test, and deploy specific domain services.
- **Technology Flexibility**: Services can adopt appropriate tech stacks suited to their domain.
- **Isolated Deployments**: Releases are scoped to individual services rather than requiring all-at-once monolithic deployments.
