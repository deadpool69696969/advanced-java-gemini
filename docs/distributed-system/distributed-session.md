# How to Implement Distributed Sessions?

## Interview Question

How do you implement distributed Session management in a clustered application deployment?

## Analysis

In a single-instance monolithic application, HTTP sessions are maintained in local container RAM (e.g. Tomcat memory). In a distributed or clustered microservices environment behind a load balancer (Nginx/Gateway), subsequent requests from the same user may hit different backend nodes. Therefore, session state must be decoupled from individual app servers.

---

## Solutions

### 1. Stateless Authentication (JWT Token)

Completely avoid server-side sessions. Encode user authentication state into a signed JSON Web Token (JWT) sent via HTTP headers (e.g., `Authorization: Bearer <token>`). Any server instance can verify the signature statelessly without cross-node synchronization.

### 2. Spring Session + Redis (Recommended)

Spring Session decouples session management from container runtimes (Tomcat, Jetty, Netty) and automatically intercepts `HttpServletRequest.getSession()` calls using a Servlet Filter (`springSessionRepositoryFilter`), storing session state in Redis.

#### Dependency Configuration (`pom.xml`):
```xml
<dependency>
    <groupId>org.springframework.session</groupId>
    <artifactId>spring-session-data-redis</artifactId>
</dependency>
<dependency>
    <groupId>org.springframework.boot</groupId>
    <artifactId>spring-boot-starter-data-redis</artifactId>
</dependency>
```

#### Application Annotation (`SpringBoot`):
```java
@EnableRedisHttpSession(maxInactiveIntervalInSeconds = 1800)
@Configuration
public class RedisSessionConfig {
}
```

#### Controller Usage:
```java
@RestController
@RequestMapping("/session")
public class SessionController {

    @PostMapping("/login")
    public String login(HttpServletRequest request, @RequestParam String username) {
        request.getSession().setAttribute("user", username);
        return "Logged in successfully";
    }

    @GetMapping("/user")
    public String getUser(HttpServletRequest request) {
        return (String) request.getSession().getAttribute("user");
    }
}
```

### 3. Tomcat + Redis (Legacy)

Uses custom Tomcat manager extensions like `tomcat-redis-session-manager` configured in Tomcat's `context.xml`. This approach couples session management to specific container runtimes and is obsolete in modern Spring Boot/cloud-native environments.

## Summary

In modern Java architectures:
- **Stateless Services**: Use **JWT Tokens** (ideal for REST APIs).
- **Stateful Web Apps**: Use **Spring Session + Redis** (container-agnostic, transparent `HttpSession` API compatibility).

