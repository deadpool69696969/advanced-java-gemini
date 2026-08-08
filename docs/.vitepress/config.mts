import { defineConfig } from "vitepress";

export default defineConfig({
  title: "advanced-java",
  description: "Advanced Java Architecture & Interview Guide",
  lang: "en-US",
  ignoreDeadLinks: true,
  themeConfig: {
    search: {
      provider: 'local'
    },
    footer: {
      message: 'Released under the CC-BY-SA-4.0 license.',
      copyright: `Copyright © 2018-${new Date().getFullYear()} <a href="https://github.com/doocs">Doocs</a>`
    },
    logo: '/icon.png',
    docFooter: {
      prev: 'Previous',
      next: 'Next'
    },
    editLink: {
      pattern: 'https://github.com/doocs/advanced-java/edit/main/docs/:path',
      text: 'Edit on GitHub'
    },
    nav: [
      { text: "Home", link: "/" },
      { text: "High Concurrency Architecture", link: "/high-concurrency/mq-interview.md" },
      {
        text: "Distributed Systems",
        link: "/distributed-system/distributed-system-interview.md",
      },
      {
        text: "High Availability Architecture",
        link: "/high-availability/hystrix-introduction.md",
      },
      {
        text: "Microservices Architecture",
        link: "/micro-services/microservices-introduction.md",
      },
      { text: "Massive Data Processing", link: "/big-data/find-common-urls.md" },
    ],

    sidebar: [
      {
        text: "High Concurrency Architecture",
        collapsed: true,
        items: [
          {
            text: "Message Queue",
            link: "/high-concurrency/mq-interview.md",
            collapsed: true,
            items: [
              {
                text: "Why use message queues?",
                link: "/high-concurrency/why-mq.md",
              },
              {
                text: "How to ensure high availability of message queues?",
                link: "/high-concurrency/how-to-ensure-high-availability-of-message-queues.md",
              },
              {
                text: "How to prevent duplicate message consumption?",
                link: "/high-concurrency/how-to-ensure-that-messages-are-not-repeatedly-consumed.md",
              },
              {
                text: "How to ensure reliable message transmission?",
                link: "/high-concurrency/how-to-ensure-the-reliable-transmission-of-messages.md",
              },
              {
                text: "How to ensure message ordering?",
                link: "/high-concurrency/how-to-ensure-the-order-of-messages.md",
              },
              {
                text: "How to handle message delays and expiration?",
                link: "/high-concurrency/mq-time-delay-and-expired-failure.md",
              },
              {
                text: "How to design a message queue?",
                link: "/high-concurrency/mq-design.md",
              },
            ],
          },
          {
            text: "Search Engine",
            collapsed: true,
            link: "/high-concurrency/es-introduction.md",
            items: [
              {
                text: "Elasticsearch Distributed Architecture Principles",
                link: "/high-concurrency/es-architecture.md",
              },
              {
                text: "Elasticsearch Data Writing Principles",
                link: "/high-concurrency/es-write-query-search.md",
              },
              {
                text: "Elasticsearch Query Performance Optimization",
                link: "/high-concurrency/es-optimizing-query-performance.md",
              },
              {
                text: "Elasticsearch Production Cluster Architecture",
                link: "/high-concurrency/es-production-cluster.md",
              },
            ],
          },
          {
            text: "Cache",
            collapsed: true,
            items: [
              {
                text: "Caching Usage Strategies",
                link: "/high-concurrency/why-cache.md",
              },
              {
                text: "Redis vs Memcached Differences",
                link: "/high-concurrency/redis-single-thread-model.md",
              },
              {
                text: "Redis Data Types and Scenarios",
                link: "/high-concurrency/redis-data-types.md",
              },
              {
                text: "Redis Expiration Policies",
                link: "/high-concurrency/redis-expiration-policies-and-lru.md",
              },
              {
                text: "Redis High Concurrency and High Availability",
                link: "/high-concurrency/how-to-ensure-high-concurrency-and-high-availability-of-redis.md",
              },
              {
                text: "Redis Master-Slave Architecture",
                link: "/high-concurrency/redis-master-slave.md",
              },
              {
                text: "Redis Persistence Mechanisms",
                link: "/high-concurrency/redis-persistence.md",
              },
              {
                text: "Sentinel Clusters for High Availability",
                link: "/high-concurrency/redis-sentinel.md",
              },
              {
                text: "Redis Cluster Mode Principles",
                link: "/high-concurrency/redis-cluster.md",
              },
              {
                text: "Cache Avalanche, Penetration, and Breakdown",
                link: "/high-concurrency/redis-caching-avalanche-and-caching-penetration.md",
              },
              {
                text: "Cache and Database Consistency",
                link: "/high-concurrency/redis-consistence.md",
              },
              {
                text: "Redis Concurrency Competition Issues",
                link: "/high-concurrency/redis-cas.md",
              },
              {
                text: "Redis Production Deployment Strategies",
                link: "/high-concurrency/redis-production-environment.md",
              },
            ],
          },
          {
            text: "Database Sharding and Partitioning",
            collapsed: true,
            items: [
              {
                text: "Why shard and partition databases?",
                link: "/high-concurrency/database-shard.md",
              },
              {
                text: "How to transition database sharding smoothly?",
                link: "/high-concurrency/database-shard-method.md",
              },
              {
                text: "Dynamic Expansion and Contraction Strategies",
                link: "/high-concurrency/database-shard-dynamic-expand.md",
              },
              {
                text: "How to handle Primary Key IDs?",
                link: "/high-concurrency/database-shard-global-id-generate.md",
              },
            ],
          },
          {
            text: "Read-Write Separation",
            items: [
              {
                text: "How to implement read-write separation?",
                link: "/high-concurrency/mysql-read-write-separation.md",
              },
            ],
          },
          {
            text: "High Concurrency Systems",
            items: [
              {
                text: "How to design a high-concurrency system?",
                link: "/high-concurrency/high-concurrency-design.md",
              },
            ],
          },
          {
            text: "Rate Limiting",
            items: [
              {
                text: "Rate Limiting Implementation Strategies",
                link: "/high-concurrency/how-to-limit-current.md",
              },
            ],
          },
        ],
      },
      {
        text: "Distributed Systems",
        collapsed: true,
        items: [
          {
            text: "Interview Series Questions",
            link: "/distributed-system/distributed-system-interview.md",
          },
          {
            text: "System Decomposition",
            items: [
              {
                text: "Why decompose a system?",
                link: "/distributed-system/why-dubbo.md",
              },
            ],
          },
          {
            text: "Distributed Service Frameworks",
            collapsed: true,
            items: [
              {
                text: "Dubbo Working Principles",
                link: "/distributed-system/dubbo-operating-principle.md",
              },
              {
                text: "Dubbo Serialization Protocols",
                link: "/distributed-system/dubbo-serialization-protocol.md",
              },
              {
                text: "Dubbo Load Balancing and Fault Tolerance",
                link: "/distributed-system/dubbo-load-balancing.md",
              },
              {
                text: "Dubbo SPI Design Philosophy",
                link: "/distributed-system/dubbo-spi.md",
              },
              {
                text: "Service Governance Strategies",
                link: "/distributed-system/dubbo-service-management.md",
              },
              {
                text: "API Idempotency Design",
                link: "/distributed-system/distributed-system-idempotency.md",
              },
              {
                text: "API Ordering Design",
                link: "/distributed-system/distributed-system-request-sequence.md",
              },
              {
                text: "Designing a Dubbo-like RPC Framework",
                link: "/distributed-system/dubbo-rpc-design.md",
              },
              {
                text: "What is P in CAP Theorem?",
                link: "/distributed-system/distributed-system-cap.md",
              },
            ],
          },
          {
            text: "Distributed Locks",
            collapsed: true,
            items: [
              {
                text: "Zookeeper Application Scenarios",
                link: "/distributed-system/zookeeper-application-scenarios.md",
              },
              {
                text: "Redis vs Zookeeper Distributed Locks",
                link: "/distributed-system/distributed-lock-redis-vs-zookeeper.md",
              },
            ],
          },
          {
            text: "Distributed Transactions",
            items: [
              {
                text: "Distributed Transaction Principles",
                link: "/distributed-system/distributed-transaction.md",
              },
            ],
          },
          {
            text: "Distributed Sessions",
            items: [
              {
                text: "How to implement distributed sessions?",
                link: "/distributed-system/distributed-session.md",
              },
            ],
          },
        ],
      },
      {
        text: "High Availability Architecture",
        collapsed: true,
        items: [
          {
            text: "Hystrix High Availability",
            collapsed: true,
            items: [
              {
                text: "Introduction to Hystrix",
                link: "/high-availability/hystrix-introduction.md",
              },
              {
                text: "Product Detail Page Architecture Design",
                link: "/high-availability/e-commerce-website-detail-page-architecture.md",
              },
              {
                text: "Thread Pool Isolation",
                link: "/high-availability/hystrix-thread-pool-isolation.md",
              },
              {
                text: "Semaphore Isolation",
                link: "/high-availability/hystrix-semphore-isolation.md",
              },
              {
                text: "Fine-Grained Isolation Strategies",
                link: "/high-availability/hystrix-execution-isolation.md",
              },
              {
                text: "Execution Principles",
                link: "/high-availability/hystrix-process.md",
              },
              {
                text: "Request Cache Caching",
                link: "/high-availability/hystrix-request-cache.md",
              },
              {
                text: "Local Fallback Cache",
                link: "/high-availability/hystrix-fallback.md",
              },
              {
                text: "Circuit Breaker Principles",
                link: "/high-availability/hystrix-circuit-breaker.md",
              },
              {
                text: "Rate Limiting and Thread Pool Isolation",
                link: "/high-availability/hystrix-thread-pool-current-limiting.md",
              },
              {
                text: "Timeout Protection Mechanisms",
                link: "/high-availability/hystrix-timeout.md",
              },
            ],
          },
          {
            text: "Circuit Breaking and Fallback",
            items: [
              {
                text: "Sentinel vs Hystrix",
                link: "/high-availability/sentinel-vs-hystrix.md",
              },
            ],
          },
        ],
      },
      {
        text: "Microservices Architecture",
        collapsed: true,
        items: [
          {
            text: "Microservice Concepts",
            collapsed: true,
            items: [
              {
                text: "Microservice Architecture Overview",
                link: "/micro-services/microservices-introduction.md",
              },
              {
                text: "From Monolith to Microservices",
                link: "/micro-services/migrating-from-a-monolithic-architecture-to-a-microservices-architecture.md",
              },
              {
                text: "Event-Driven Data Management",
                link: "/micro-services/event-driven-data-management-for-microservices.md",
              },
              {
                text: "Choosing Deployment Strategies",
                link: "/micro-services/choose-microservice-deployment-strategy.md",
              },
            ],
          },
          {
            text: "Spring Cloud Architecture",
            collapsed: true,
            items: [
              {
                text: "Inter-Microservice Communication Mechanisms",
                link: "/micro-services/what's-microservice-how-to-communicate.md",
              },
              {
                text: "Microservices Technology Stack",
                link: "/micro-services/micro-services-technology-stack.md",
              },
              {
                text: "Microservices Governance Strategies",
                link: "/micro-services/micro-service-governance.md",
              },
              {
                text: "Eureka Service Registration and Discovery",
                link: "/micro-services/how-eureka-enable-service-discovery-and-service-registration.md",
              },
            ],
          },
        ],
      },
      {
        text: "Massive Data Processing",
        collapsed: true,
        items: [
          { text: "Find Duplicate URLs", link: "/big-data/find-common-urls.md" },
          { text: "Find High Frequency Words", link: "/big-data/find-top-100-words.md" },
          { text: "Find Top Access IPs", link: "/big-data/find-top-1-ip.md" },
          {
            text: "Find Unique Integers",
            link: "/big-data/find-no-repeat-number.md",
          },
          {
            text: "Check Number Existence",
            link: "/big-data/find-a-number-if-exists.md",
          },
          {
            text: "Find Top Search Queries",
            link: "/big-data/find-hotest-query-string.md",
          },
          {
            text: "Count Distinct Phone Numbers",
            link: "/big-data/count-different-phone-numbers.md",
          },
          {
            text: "Find the Median",
            link: "/big-data/find-mid-value-in-500-millions.md",
          },
          {
            text: "Sort Search Queries by Frequency",
            link: "/big-data/sort-the-query-strings-by-counts.md",
          },
          {
            text: "Find Top 500 Numbers",
            link: "/big-data/find-rank-top-500-numbers.md",
          },
        ],
      },
    ],

    socialLinks: [
      { icon: "github", link: "https://github.com/doocs/advanced-java" },
    ],
  },
  head: [
    ['link', { rel: 'icon', type: 'image/png', href: '/favicon-32x32.png' }],
    [
      'script',
      { async: '', src: 'https://www.googletagmanager.com/gtag/js?id=G-GWYHFTEDNE' }
    ],
    [
      'script',
      {},
      `window.dataLayer = window.dataLayer || [];
      function gtag(){dataLayer.push(arguments);}
      gtag('js', new Date());
      gtag('config', 'G-GWYHFTEDNE');`
    ]
  ],
  cleanUrls: true,
  sitemap: {
    hostname: 'https://java.doocs.org'
  },
  vite: {
    server: {
      host: '0.0.0.0',
      port: 3000,
    },
    build: {
      // Local search index (~860 kB) is lazy-loaded; size is expected for this doc set.
      chunkSizeWarningLimit: 1000,
    },
  },
});
