# Dubbo Extension Mechanism (SPI)

## Interview Question

What is SPI (Service Provider Interface)? How does Dubbo implement its custom extension mechanism (Dubbo SPI)? How differs from standard Java JDK SPI?

## Analysis

**SPI (Service Provider Interface)** is a plugin discovery mechanism. It allows framework developers to define an interface while letting third parties provide concrete implementations loaded dynamically at runtime via configuration files.

---

## 1. Standard Java JDK SPI vs. Dubbo SPI

### Java JDK SPI Limitations
- **Eager Loading**: JDK SPI loads all implementation classes declared in `META-INF/services/` at once, wasting memory and CPU time if an implementation is heavy or never used.
- **No Key-Value Alias Support**: Only lists implementation class names line by line without programmatic key-value lookup.
- **Lacks Adaptive / IoC Capabilities**: No built-in dependency injection or adaptive wrapper mechanism.

### Key Advantages of Dubbo SPI
- **Lazy Loading with Key-Value Map**: Implementation classes are declared as key-value pairs (e.g., `dubbo=com.apache.dubbo.rpc.protocol.dubbo.DubboProtocol`). Instances are loaded lazily on demand.
- **Adaptive Extensions (`@Adaptive`)**: Dynamically determines which implementation instance to invoke at runtime based on URL parameters.
- **Extension Wrapper / AOP**: Supports wrapping extensions in decorator classes to provide cross-cutting concerns (logging, metrics).

---

## 2. Dubbo SPI Mechanics

### Interface Annotation `@SPI`
Interfaces marked with `@SPI("default_key")` enable Dubbo SPI discovery.

```java
@SPI("dubbo")
public interface Protocol {
    int getDefaultPort();

    @Adaptive
    <T> Exporter<T> export(Invoker<T> invoker) throws RpcException;

    @Adaptive
    <T> Invoker<T> refer(Class<T> type, URL url) throws RpcException;
}
```

### Configuration Directory Mapping
Dubbo searches the following directories in classpath JARs:
- `META-INF/dubbo/internal/` (Official Dubbo internal extensions)
- `META-INF/dubbo/` (User custom extensions)
- `META-INF/services/` (JDK SPI compatible)

File name: `META-INF/dubbo/internal/org.apache.dubbo.rpc.Protocol`

```properties
dubbo=org.apache.dubbo.rpc.protocol.dubbo.DubboProtocol
http=org.apache.dubbo.rpc.protocol.http.HttpProtocol
grpc=org.apache.dubbo.rpc.protocol.grpc.GrpcProtocol
```

### Loading Extensions Programmatically
```java
Protocol protocol = ExtensionLoader.getExtensionLoader(Protocol.class).getAdaptiveExtension();
```

---

## 3. How to Custom Extend Dubbo Components

1. Create a Java project and implement a Dubbo interface (e.g. `Protocol` or `Filter`).
2. Add a descriptor file at `src/main/resources/META-INF/dubbo/org.apache.dubbo.rpc.Protocol`:
   ```properties
   custom=com.example.dubbo.CustomProtocol
   ```
3. Package the project into a JAR and include it as a dependency in your Dubbo application.
4. Reference your extension key in XML or annotations:
   ```xml
   <dubbo:protocol name="custom" port="20880" />
   ```

![dubbo-spi](./images/dubbo-spi.png)

