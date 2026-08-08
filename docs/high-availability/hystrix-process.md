# Deep Dive into Hystrix Execution Internal Principles

Previously, we learned about Hystrix's fundamental high-availability capabilities: **Resource Isolation** + **Rate Limiting**.

- Create command
- Execute this command
- Configure the group and thread pool corresponding to this command

Here, we will explain what happens under the hood when you execute a command by calling its `execute()` method: Hystrix's underlying execution workflow, steps, and principles.

During this workflow explanation, I will also introduce other core and important features of Hystrix.

Below is the overall flowchart of the 8 major steps. I will explain each step in detail. As you learn, referencing this flowchart will keep your thinking clear.

![hystrix-process](./images/new-hystrix-process.jpg)

## Step 1: Create Command

A `HystrixCommand` or `HystrixObservableCommand` object represents a single request or call made to a dependent service. When creating it, you can pass any required parameters into the constructor.

- `HystrixCommand`: Used to return a single result.
- `HystrixObservableCommand`: Used to return an Observable that emits multiple results.

```java
// Synchronous/Asynchronous call returning a single result
GetProductInfoCommand command = new GetProductInfoCommand(productId);

// Call returning an Observable emitting multiple results
GetProductInfosCommand observableCommand = new GetProductInfosCommand(productIds);
```

## Step 2: Call Command Execution Method

There are 4 main ways to execute a command:

1. `execute()`: Synchronous execution, blocks until the result is returned or an exception is thrown.
2. `queue()`: Asynchronous execution, returns a `Future` immediately.
3. `observe()`: Subscribes to the `Observable` immediately, triggers execution, and returns a copied `Observable`.
4. `toObservable()`: Returns a raw `Observable`. Execution begins only when you subscribe to it.

```java
// 1. Synchronous
ProductInfo productInfo = command.execute();

// 2. Asynchronous
Future<ProductInfo> future = command.queue();

// 3. Hot Observable
Observable<ProductInfo> observable = command.observe();

// 4. Cold Observable
Observable<ProductInfo> coldObservable = command.toObservable();
```

## Step 3: Check Request Cache

If request caching (`Request Cache`) is enabled for the command and a cached response exists for the current request key, Hystrix immediately returns the cached response from memory without executing subsequent logic.

## Step 4: Check Circuit Breaker Status

Hystrix checks whether the circuit breaker (`Circuit Breaker`) is open:

- If the circuit breaker is **OPEN**, Hystrix skips command execution and directly invokes fallback logic (Step 8).
- If the circuit breaker is **CLOSED**, Hystrix proceeds to check resource limits (Step 5).

## Step 5: Check Resource Limits (Thread Pool / Semaphore)

Hystrix checks whether the resources (thread pool or semaphore) associated with the command are full:

- If the thread pool queue is full or semaphore capacity is exhausted, Hystrix rejects the request and directly invokes fallback logic (Step 8).

## Step 6: Execute User Code (`run()` / `construct()`)

Hystrix invokes the user-defined logic:

- `HystrixCommand.run()`
- `HystrixObservableCommand.construct()`

If execution succeeds within the timeout window, Hystrix logs execution metrics and returns the result. If execution times out or throws an exception, it proceeds to Step 8 (Fallback).

## Step 7: Calculate Circuit Breaker Health Metrics

Hystrix reports success, failure, timeout, and rejection metrics to the circuit breaker engine. The circuit breaker calculates error rates to determine whether to trip open or close.

## Step 8: Fallback Execution

When any of the following failure conditions occur:

1. Execution fails or throws an exception.
2. Request times out (`Timeout`).
3. Command execution is rejected due to resource limits (Thread Pool / Semaphore full).
4. Circuit breaker is open.

Hystrix calls `getFallback()` or `resumeWithFallback()` to return fallback data or a default error response.

---

### Summary of the 8 Execution Steps

1. Construct a Command object.
2. Call the execution method (`execute`, `queue`, `observe`, `toObservable`).
3. Check request cache.
4. Check circuit breaker status.
5. Check thread pool / semaphore capacity.
6. Run user code (`run` / `construct`).
7. Calculate health metrics for circuit breaker.
8. Execute fallback logic on failure.
