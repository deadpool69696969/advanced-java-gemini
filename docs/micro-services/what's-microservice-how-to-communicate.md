# What are Microservices? How Do Microservices Communicate Independently?

## What are Microservices

-   A microservices architecture is a distributed system that divides an application into distinct service units based on business capabilities, overcoming the performance limitations and other shortcomings of monolithic systems.
-   Microservices represent an architectural style in which a large software application is composed of multiple service units. These service units can be deployed independently, and each unit is loosely coupled with the others.

> Origin of the microservices concept: [Microservices](https://martinfowler.com/articles/microservices.html)

## How Microservices Communicate Independently

### Synchronous Communication

#### REST HTTP Protocol

REST requests are the most commonly used communication method in microservices, relying on the HTTP/HTTPS protocols. The characteristics of RESTful services are:

1. Every URI represents a single resource.
2. Clients use four verbs representing operations to act upon server-side resources: `GET` to retrieve resources, `POST` to create resources (and sometimes update them), `PUT` to update resources, and `DELETE` to delete resources.
3. Resources are manipulated through their representations.
4. Resource representations are typically in XML or HTML format.
5. Interactions between the client and server are stateless across requests; every request from the client to the server must contain all the information necessary to understand the request.

For example, a service provider offers the following endpoint:

```java
@RestController
@RequestMapping("/communication")
public class RestControllerDemo {
    @GetMapping("/hello")
    public String s() {
        return "hello";
    }
}
```

Another service needs to invoke this endpoint. The caller simply sends a request according to the API documentation to retrieve the result:

```java
@RestController
@RequestMapping("/demo")
public class RestDemo{
    @Autowired
    RestTemplate restTemplate;

    @GetMapping("/hello2")
    public String s2() {
        String forObject = restTemplate.getForObject("http://localhost:9013/communication/hello", String.class);
        return forObject;
    }
}
```

Services can communicate with each other using this approach.

#### RPC TCP Protocol

RPC (Remote Procedure Call) can be simply understood as one node requesting a service provided by another node. Its workflow is as follows:

1. Execute the client-side call statement and pass parameters.
2. Call the local system to send a network message.
3. The message is transmitted to the remote host.
4. The server receives the message and extracts the parameters.
5. Execute the remote procedure (service) based on the call request and parameters.
6. Upon completion of execution, return the result to the server handle.
7. The server handle returns the result, and invokes the remote host's system network service to send the result back.
8. The message is transmitted back to the local host.
9. The client handle receives the message via the local host's network service.
10. The client receives the result data returned by the call statement.

Here is an example.

First, you need a server:

```java
import java.io.IOException;
import java.io.ObjectInputStream;
import java.io.ObjectOutputStream;
import java.lang.reflect.Method;
import java.net.InetSocketAddress;
import java.net.ServerSocket;
import java.net.Socket;
import java.util.concurrent.ConcurrentHashMap;
import java.util.concurrent.ExecutorService;
import java.util.concurrent.Executors;

/**
 * RPC Server used to register interfaces and implementation classes for remote methods
 */
public class RPCServer {
    private static ExecutorService executor = Executors.newFixedThreadPool(Runtime.getRuntime().availableProcessors());

    private static final ConcurrentHashMap<String, Class> serviceRegister = new ConcurrentHashMap<>();

    /**
     * Register method
     * @param service
     * @param impl
     */
    public void register(Class service, Class impl) {
        serviceRegister.put(service.getSimpleName(), impl);
    }

    /**
     * Start method
     * @param port
     */
    public void start(int port) {
        ServerSocket socket = null;
        try {
            socket = new ServerSocket();
            socket.bind(new InetSocketAddress(port));
            System.out.println("Service started");
            System.out.println(serviceRegister);
            while (true) {
                executor.execute(new Task(socket.accept()));
            }
        } catch (Exception e) {
            e.printStackTrace();
        } finally {
            if (socket != null) {
                try {
                    socket.close();
                } catch (IOException e) {
                    e.printStackTrace();
                }
            }
        }
    }

    private static class Task implements Runnable {
        Socket client = null;

        public Task(Socket client) {
            this.client = client;
        }

        @Override
        public void run() {
            ObjectInputStream input = null;
            ObjectOutputStream output = null;
            try {
                input = new ObjectInputStream(client.getInputStream());
                // Read the content written by the peer in order
                String serviceName = input.readUTF();
                String methodName = input.readUTF();
                Class<?>[] parameterTypes = (Class<?>[]) input.readObject();
                Object[] arguments = (Object[]) input.readObject();
                Class serviceClass = serviceRegister.get(serviceName);
                if (serviceClass == null) {
                    throw new ClassNotFoundException(serviceName + " not found!");
                }
                Method method = serviceClass.getMethod(methodName, parameterTypes);
                Object result = method.invoke(serviceClass.newInstance(), arguments);

                output = new ObjectOutputStream(client.getOutputStream());
                output.writeObject(result);
            } catch (Exception e) {
                e.printStackTrace();

            } finally {
                try {
                    // Omitting the output != null check for closing logic here for brevity
                    output.close();
                    input.close();
                    client.close();
                } catch (IOException e) {
                    e.printStackTrace();
                }

            }
        }
    }

}
```

Next, you need a client:

```java
import java.io.ObjectInputStream;
import java.io.ObjectOutputStream;
import java.lang.reflect.InvocationHandler;
import java.lang.reflect.Method;
import java.lang.reflect.Proxy;
import java.net.InetSocketAddress;
import java.net.Socket;

/**
 * RPC Client
 */
public class RPCclient<T> {
    /**
     * Send parameters to RPCServer via dynamic proxy, and process the returned result into the correct entity
     */
    public static <T> T getRemoteProxyObj(final Class<T> service, final InetSocketAddress addr) {

        return (T) Proxy.newProxyInstance(service.getClassLoader(), new Class<?>[]{service}, new InvocationHandler() {
            @Override
            public Object invoke(Object proxy, Method method, Object[] args) throws Throwable {

                Socket socket = null;
                ObjectOutputStream out = null;
                ObjectInputStream input = null;
                try {
                    socket = new Socket();
                    socket.connect(addr);

                    // Send the entity class and parameters to the remote caller
                    out = new ObjectOutputStream(socket.getOutputStream());
                    out.writeUTF(service.getSimpleName());
                    out.writeUTF(method.getName());
                    out.writeObject(method.getParameterTypes());
                    out.writeObject(args);

                    input = new ObjectInputStream(socket.getInputStream());
                    return input.readObject();
                } catch (Exception e) {
                    e.printStackTrace();
                } finally {
                    out.close();
                    input.close();
                    socket.close();
                }
                return null;
            }
        });

    }

}
```

Then, define a remote test method:

```java
public interface Tinterface {
    String send(String msg);
}

public class TinterfaceImpl implements Tinterface {
    @Override
    public String send(String msg) {
        return "send message " + msg;
    }
}
```

The test code is as follows:

```java
import java.net.InetSocketAddress;


public class RunTest {
    public static void main(String[] args) {
        new Thread(new Runnable() {
            @Override
            public void run() {
                RPCServer rpcServer = new RPCServer();
                rpcServer.register(Tinterface.class, TinterfaceImpl.class);
                rpcServer.start(10000);
            }
        }).start();
        Tinterface tinterface = RPCclient.getRemoteProxyObj(Tinterface.class, new InetSocketAddress("localhost", 10000));
        System.out.println(tinterface.send("rpc test case"));

    }
}
```

Output: `send message rpc test case`.

### Asynchronous Communication

#### Message Brokers

Common message brokers include Kafka, ActiveMQ, RabbitMQ, and RocketMQ, with common protocols being AMQP, MQTT, STOMP, and XMPP. We will not expand further on message queues here; please refer to their official documentation for specific usage details.