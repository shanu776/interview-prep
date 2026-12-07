/* =========================================================================
       DATA MODEL: 9 SPRING BOOT SECTIONS + INTERACTIVE SCHEMATICS + TABLES
       ========================================================================= */

    const SECTIONS = [
      {
        id: `core-spring`,
        num: `01`,
        title: `Core Spring & IoC`,
        summary: `Inversion of Control (IoC) shifts object instantiation and dependency wiring from application code to the Spring container. Mastering BeanFactory vs. ApplicationContext, proxy semantics, and the bean lifecycle explains almost every "magic" behavior in Spring Boot.`,
        interactiveSchematic: {
          title: `Interactive Spring Bean Lifecycle Pipeline (Click any phase)`,
          nodes: [
            { step: `01`, label: `Instantiation`, detail: `Spring invokes the bean constructor (via reflection or CGLIB factory method) and allocates the raw Java instance.` },
            { step: `02`, label: `Populate Properties`, detail: `Dependencies are injected via constructor arguments (preferred), setter methods, or @Autowired fields.` },
            { step: `03`, label: `Aware Callbacks`, detail: `Container-aware hooks run in order: BeanNameAware, BeanClassLoaderAware, and ApplicationContextAware.` },
            { step: `04`, label: `BPP: Before Init`, detail: `BeanPostProcessor.postProcessBeforeInitialization() executes—e.g., ApplicationContextAwareProcessor & InitDestroyAnnotationBeanPostProcessor preparation.` },
            { step: `05`, label: `@PostConstruct`, detail: `Initialization callbacks run: @PostConstruct first, then InitializingBean.afterPropertiesSet(), then custom @Bean(initMethod=...).` },
            { step: `06`, label: `BPP: After Init (AOP)`, detail: `BeanPostProcessor.postProcessAfterInitialization() wraps the bean in a JDK Dynamic Proxy or CGLIB proxy for @Transactional, @Async, and @Cacheable.` },
            { step: `07`, label: `@PreDestroy`, detail: `On graceful ApplicationContext shutdown, @PreDestroy, DisposableBean.destroy(), and custom destroyMethod release pools and connections.` }
          ]
        },
        referenceTable: {
          caption: `Spring Bean Scopes & Thread-Safety Contract`,
          headers: [`Scope`, `Lifecycle`, `Typical Use Case`, `Thread-Safety Rule`],
          rows: [
            [`singleton (default)`, `One instance per ApplicationContext`, `Services, Repositories, Controllers`, `Must be stateless or thread-safe (Atomic/synchronized)`],
            [`prototype`, `New instance on every getBean() / injection`, `Stateful command or builder objects`, `Container does NOT invoke @PreDestroy on prototype beans`],
            [`request`, `One instance per HTTP request`, `Request-scoped tracing or tenant context`, `Inject into singletons via scoped proxy (ScopedProxyMode.TARGET_CLASS)`],
            [`session`, `One instance per HTTP session`, `Shopping cart in stateful web apps`, `Serialize state carefully; avoid in stateless REST APIs`],
            [`application`, `One instance per ServletContext`, `Shared servlet-level caches`, `Singleton across all Spring contexts in the same ServletContext`]
          ]
        },
        questions: [
          {
            id: `cs-1`,
            difficulty: `CORE`,
            q: `How do BeanFactory and ApplicationContext differ, and which one does Spring Boot use?`,
            directAnswer: `BeanFactory is the foundational IoC interface providing basic dependency injection and lazy bean instantiation. ApplicationContext extends BeanFactory with enterprise capabilities—eager singleton initialization on startup, MessageSource i18n, ApplicationEventPublisher, environment/profile resolution, and automatic BeanPostProcessor registration. Spring Boot always boots an ApplicationContext (e.g., AnnotationConfigServletWebServerApplicationContext).`,
            deepDive: `Because ApplicationContext eagerly instantiates all non-lazy singleton beans at startup, configuration errors like missing dependencies or invalid @Value expressions fail fast during boot rather than surfacing on the first user HTTP request. Under the hood, DefaultListableBeanFactory still stores the BeanDefinition registry inside the ApplicationContext.`,
            codeLang: `Java (Spring Boot Startup)`,
            code: `@SpringBootApplication
public class OrderApp {
  public static void main(String[] args) {
    // Returns AnnotationConfigServletWebServerApplicationContext
    ConfigurableApplicationContext ctx =
        SpringApplication.run(OrderApp.class, args);

    OrderService service = ctx.getBean(OrderService.class);
    // Publish domain event via ApplicationContext (ApplicationEventPublisher)
    ctx.publishEvent(new OrderCreatedEvent(this, "ORD-1042"));
  }
}`,
            trap: `Follow-up Trap: "Can you make a bean lazy in ApplicationContext?" Yes—annotate with @Lazy or set spring.main.lazy-initialization=true, but warn the interviewer that lazy init delays startup errors and increases first-request latency.`
          },
          {
            id: `cs-2`,
            difficulty: `CORE`,
            q: `Why is Constructor Injection strongly preferred over Field Injection (@Autowired), and how do circular dependencies behave?`,
            directAnswer: `Constructor injection enforces immutability (final fields), guarantees the bean is never in a partially initialized state, exposes hidden coupling (too many constructor args signal a Single Responsibility violation), and makes unit testing trivial without Reflection or a Spring container. Field injection hides dependencies and breaks plain JUnit instantiation.`,
            deepDive: `In Spring Boot 2.6+, circular dependencies are prohibited by default (spring.main.allow-circular-references=false). Constructor circular dependencies fail immediately with BeanCurrentlyInCreationException because neither object can be constructed first. While Spring could resolve setter/field cycles using its three-level singleton cache (singletonFactories early ObjectFactory exposure), Boot disables it to enforce clean acyclic architecture.`,
            codeLang: `Java (Constructor vs. Field Injection)`,
            code: `@Service
public class PaymentService {
  private final PaymentGateway gateway;
  private final LedgerRepository ledger;

  // Single constructor: @Autowired is optional since Spring 4.3
  public PaymentService(PaymentGateway gateway, LedgerRepository ledger) {
    this.gateway = gateway;
    this.ledger = ledger;
  }
}

// Plain unit test without SpringExtension:
// new PaymentService(mockGateway, mockLedger);`,
            trap: `Follow-up Trap: "How do you break a circular dependency without enabling allow-circular-references?" Extract the shared logic into a third service, use ApplicationEventPublisher for decoupled events, or apply @Lazy on one constructor parameter as a last resort.`
          },
          {
            id: `cs-3`,
            difficulty: `SENIOR`,
            q: `What is the difference between @Configuration (proxyBeanMethods = true) and @Configuration(proxyBeanMethods = false) or @Component?`,
            directAnswer: `By default (@Configuration), Spring wraps the config class in a CGLIB subclass proxy (Full mode). When one @Bean method calls another @Bean method directly, the proxy intercepts the call and returns the existing singleton from the container instead of creating a new object. In @Component or proxyBeanMethods = false (Lite mode), direct inter-bean method calls bypass the container and instantiate a brand-new unproxied object each time.`,
            deepDive: `Lite mode avoids CGLIB bytecode generation and speeds up startup, which is why Spring Boot's internal AutoConfiguration classes extensively use @AutoConfiguration(proxyBeanMethods = false) and accept dependencies as @Bean method parameters rather than calling sibling methods directly.`,
            codeLang: `Java (Full vs. Lite Configuration)`,
            code: `@Configuration(proxyBeanMethods = false) // Lite mode: faster boot, no CGLIB proxy
public class MessagingConfig {

  @Bean
  public ConnectionFactory connectionFactory() {
    return new PooledConnectionFactory();
  }

  // Inject as parameter instead of calling connectionFactory() directly!
  @Bean
  public MessageSender messageSender(ConnectionFactory factory) {
    return new MessageSender(factory);
  }
}`,
            trap: `Follow-up Trap: "Why can't @Configuration classes or @Bean methods be final when proxyBeanMethods = true?" Because CGLIB generates a subclass at runtime and cannot override final classes or methods.`
          },
          {
            id: `cs-4`,
            difficulty: `SENIOR`,
            q: `Do @Component, @Service, @Repository, and @Controller differ functionally, or are they purely semantic stereotypes?`,
            directAnswer: `@Component, @Service, and @Controller/@RestController are functionally identical for component scanning, though @Controller/@RestController is specifically inspected by RequestMappingHandlerMapping to register HTTP routes. @Repository has a concrete runtime difference: Spring's PersistenceExceptionTranslationPostProcessor automatically wraps @Repository beans to translate vendor-specific SQL/JPA exceptions into Spring's unified DataAccessException hierarchy.`,
            deepDive: `Using the right stereotype also enables clean AOP pointcuts (e.g., targeting within(@org.springframework.stereotype.Service *)) and preserves architectural layering. Note that in Spring 6+, a class annotated only with @RequestMapping (without @Controller) is no longer registered as an MVC handler.`,
            codeLang: `Java (Stereotype & Exception Translation)`,
            code: `@Repository
public class JdbcAccountRepo {
  // Low-level SQLException / PersistenceException thrown here
  // is automatically translated into DataAccessException
  // (e.g., DuplicateKeyException, EmptyResultDataAccessException)
}

@Aspect
@Component
public class ServiceMetricsAspect {
  @Around("within(@org.springframework.stereotype.Service *)")
  public Object timeServiceCall(ProceedingJoinPoint pjp) throws Throwable {
    return pjp.proceed();
  }
}`,
            trap: `Follow-up Trap: "What happens if a singleton @Service injects a prototype @Bean?" The prototype is injected only once when the singleton is created! Use ObjectProvider<T> or @Lookup to obtain a fresh prototype per call.`
          }
        ]
      },
      {
        id: `auto-config`,
        num: `02`,
        title: `Auto-Configuration`,
        summary: `Spring Boot eliminates XML and boilerplate Java config by inspecting the classpath, existing user beans, and properties at startup. Understanding Boot 3's AutoConfiguration.imports and @Conditional evaluation order is essential for debugging starter conflicts.`,
        referenceTable: {
          caption: `Key Conditional Annotations Evaluated by Spring Boot`,
          headers: [`Annotation`, `Condition Checked`, `Typical Usage`],
          rows: [
            [`@ConditionalOnClass`, `Specified class exists on the classpath`, `Enable DataSourceAutoConfiguration only if HikariCP/JDBC is present`],
            [`@ConditionalOnMissingBean`, `No bean of this type/name is already registered`, `Provide default ObjectMapper or SecurityFilterChain unless user defines one`],
            [`@ConditionalOnProperty`, `Property exists and matches havingValue`, `Feature flags like spring.threads.virtual.enabled=true`],
            [`@ConditionalOnWebApplication`, `App is SERVLET or REACTIVE web app`, `Register DispatcherServlet vs. WebFlux HttpHandler`],
            [`@ConditionalOnBean`, `Required bean already exists in context`, `Register JpaTransactionManager only if EntityManagerFactory exists`]
          ]
        },
        questions: [
          {
            id: `ac-1`,
            difficulty: `CORE`,
            q: `What happens internally when @SpringBootApplication runs?`,
            directAnswer: `@SpringBootApplication is a composite of three annotations: @SpringBootConfiguration (marks the main @Configuration class), @ComponentScan (scans the current package and subpackages for stereotypes), and @EnableAutoConfiguration (imports AutoConfigurationImportSelector to load candidate configurations from META-INF/spring/org.springframework.boot.autoconfigure.AutoConfiguration.imports).`,
            deepDive: `In Spring Boot 2.7+, META-INF/spring.factories was deprecated and replaced in Spring Boot 3.0 by META-INF/spring/org.springframework.boot.autoconfigure.AutoConfiguration.imports, a plain line-delimited list of @AutoConfiguration classes. Spring Boot filters these candidates via spring-autoconfigure-metadata.properties before even loading classes via reflection, keeping startup fast.`,
            codeLang: `Text (META-INF/spring/org.springframework.boot.autoconfigure.AutoConfiguration.imports)`,
            code: `# Spring Boot 3.x Auto-Configuration Registration
com.acme.audit.autoconfigure.AuditAutoConfiguration
com.acme.audit.autoconfigure.AuditMetricsAutoConfiguration

# Equivalent @SpringBootApplication decomposition:
@SpringBootConfiguration
@EnableAutoConfiguration(exclude = { DataSourceAutoConfiguration.class })
@ComponentScan(basePackages = "com.acme.orders")`,
            trap: `Follow-up Trap: "Why should your main @SpringBootApplication class sit in the root package?" Because @ComponentScan scans from that package downward—putting it in com.acme.app misses beans in com.acme.service.`
          },
          {
            id: `ac-2`,
            difficulty: `SENIOR`,
            q: `How does @ConditionalOnMissingBean prevent auto-configuration collisions, and why does evaluation order matter?`,
            directAnswer: `@ConditionalOnMissingBean tells Spring Boot: "Only register this default bean if the application developer hasn't already defined one." Because user @Configuration classes are processed before @AutoConfiguration classes, user-defined beans win cleanly without needing @Primary.`,
            deepDive: `Between multiple @AutoConfiguration classes, ordering is controlled explicitly with @AutoConfiguration(after = ..., before = ...) rather than @Order (which only orders list injection, not configuration class processing). You can inspect every positive and negative condition match at runtime by passing --debug or hitting /actuator/conditions.`,
            codeLang: `Java (Safe Auto-Configuration Ordering)`,
            code: `@AutoConfiguration(after = JacksonAutoConfiguration.class)
@ConditionalOnClass(AuditClient.class)
@EnableConfigurationProperties(AuditProperties.class)
public class AuditAutoConfiguration {

  @Bean
  @ConditionalOnMissingBean
  public AuditClient auditClient(AuditProperties props, ObjectMapper mapper) {
    return new DefaultAuditClient(props.endpoint(), mapper);
  }
}`,
            trap: `Follow-up Trap: "If two auto-config classes both use @ConditionalOnBean on each other, what happens?" Never rely on @ConditionalOnBean against user beans declared in unpredictable orders unless ordering is deterministic via @AutoConfiguration(after = ...).`
          },
          {
            id: `ac-3`,
            difficulty: `ARCHITECT`,
            q: `How do you design a custom Spring Boot Starter (e.g., my-company-audit-spring-boot-starter)?`,
            directAnswer: `Split the starter into two modules (or clear packages): an autoconfigure module containing @AutoConfiguration, @ConfigurationProperties, and AutoConfiguration.imports, and a starter module whose pom.xml pulls in the autoconfigure module plus required transitive dependencies. Never put @ComponentScan inside an auto-configuration class.`,
            deepDive: `Using @ComponentScan inside a starter would hijack the consuming app's scanning or fail if packages differ. Always declare beans explicitly via @Bean methods guarded by @ConditionalOnClass, @ConditionalOnProperty, and @ConditionalOnMissingBean, and include spring-boot-configuration-processor so IDEs get autocomplete metadata for custom properties.`,
            codeLang: `XML (Starter POM Dependencies)`,
            code: `<dependencies>
  <!-- Autoconfigure module -->
  <dependency>
    <groupId>com.acme</groupId>
    <artifactId>audit-spring-boot-autoconfigure</artifactId>
  </dependency>
  <!-- Optional IDE property metadata generator -->
  <dependency>
    <groupId>org.springframework.boot</groupId>
    <artifactId>spring-boot-configuration-processor</artifactId>
    <optional>true</optional>
  </dependency>
</dependencies>`,
            trap: `Follow-up Trap: "How does spring-boot-starter-parent manage dependency versions without specifying <version> tags?" It inherits spring-boot-dependencies BOM (<dependencyManagement>), pinning tested, compatible versions across Jackson, Hibernate, Tomcat, and Micrometer.`
          }
        ]
      },
      {
        id: `servers-profiles`,
        num: `03`,
        title: `Embedded Servers & Profiles`,
        summary: `Spring Boot flips the deployment model from deploying WARs into external app servers to packaging fat JARs with an embedded servlet/reactive container. Knowing configuration precedence, immutable @ConfigurationProperties, and Java 21 Virtual Threads is critical for production readiness.`,
        referenceTable: {
          caption: `Externalized Configuration Precedence (Highest Priority Wins)`,
          headers: [`Priority`, `Source`, `Example`],
          rows: [
            [`1 (Highest)`, `Command-line arguments`, `--server.port=9090`],
            [`2`, `Java System Properties`, `-Dserver.port=9090`],
            [`3`, `OS Environment Variables`, `SERVER_PORT=9090 or SPRING_DATASOURCE_URL=...`],
            [`4`, `Profile-specific external config`, `./config/application-prod.yml (outside JAR)`],
            [`5`, `Profile-specific classpath config`, `classpath:/application-prod.yml`],
            [`6`, `Default application config`, `classpath:/application.yml`],
            [`7 (Lowest)`, `@PropertySource & SpringApplication.setDefaultProperties`, `Fallback defaults`]
          ]
        },
        questions: [
          {
            id: `sp-1`,
            difficulty: `CORE`,
            q: `How do embedded Tomcat, Jetty, and Undertow differ, and how do Java 21 Virtual Threads change Tomcat scalability?`,
            directAnswer: `Spring Boot defaults to embedded Tomcat (servlet thread-per-request model, default max 200 threads). Jetty is lightweight with strong HTTP/2 support, and Undertow (XNIO-based) historically had lower memory overhead per connection. In Spring Boot 3.2+ on Java 21, setting spring.threads.virtual.enabled=true configures Tomcat and @Async executors to use Virtual Threads, allowing tens of thousands of concurrent blocking I/O requests with minimal OS thread overhead.`,
            deepDive: `With traditional platform threads, blocking JDBC or RestClient calls tie up one of Tomcat's 200 worker threads. With Virtual Threads (Project Loom), blocking I/O unmounts the virtual thread from its carrier OS thread automatically. Note: avoid long synchronized blocks around I/O calls on Java 21 to prevent carrier thread pinning (prefer ReentrantLock; Java 24 resolves most pinning).`,
            codeLang: `YAML (application.yml — Virtual Threads & Graceful Shutdown)`,
            code: `spring:
  threads:
    virtual:
      enabled: true   # Boot 3.2+ on Java 21+

server:
  port: 8080
  shutdown: graceful  # Stop new requests, finish in-flight up to timeout
  tomcat:
    max-connections: 8192
    accept-count: 100

spring.lifecycle.timeout-per-shutdown-phase: 30s`,
            trap: `Follow-up Trap: "How do you swap Tomcat for Undertow in Maven?" Exclude spring-boot-starter-tomcat from spring-boot-starter-web and add spring-boot-starter-undertow.`
          },
          {
            id: `sp-2`,
            difficulty: `CORE`,
            q: `How do @Profile and profile-specific configuration files work, and what are Profile Groups?`,
            directAnswer: `@Profile("prod") restricts a @Component or @Configuration bean to load only when the "prod" profile is active (via spring.profiles.active=prod or SPRING_PROFILES_ACTIVE). Spring Boot also merges application-{profile}.yml on top of application.yml. Profile Groups (spring.profiles.group) let a logical profile like "production" activate multiple sub-profiles ("prod-db", "prod-security") together.`,
            deepDive: `In Boot 2.4+, multi-document YAML files use --- with spring.config.activate.on-profile: prod instead of the deprecated spring.profiles key. You can also combine boolean expressions in @Profile("!test & (prod | staging)").`,
            codeLang: `YAML (Multi-Document Profile & Grouping)`,
            code: `spring:
  profiles:
    group:
      production: "prod-db,prod-obs,prod-sec"
---
spring:
  config:
    activate:
      on-profile: prod-db
  datasource:
    hikari:
      maximum-pool-size: 30`,
            trap: `Follow-up Trap: "What happens if neither application.yml nor an active profile sets a required property?" Fail fast! Combine @ConfigurationProperties with @Validated so Boot refuses to start with a clear BindValidationException.`
          },
          {
            id: `sp-3`,
            difficulty: `SENIOR`,
            q: `Why should you choose @ConfigurationProperties (with Java Records) over @Value for application config?`,
            directAnswer: `@ConfigurationProperties supports type-safe binding of nested hierarchies, lists, maps, and Duration/DataSize types, relaxed binding (MY_APP_TIMEOUT -> my.app.timeout), JSR-303 @Validated checks at startup, and immutable Java records. @Value only injects single SpEL-evaluated strings, has no relaxed binding for complex objects, and scatters config keys across services.`,
            deepDive: `With Java 17/21 records and @ConfigurationPropertiesScan (enabled by default in Boot 3 on @SpringBootApplication), constructor binding happens automatically without needing @ConstructorBinding when there is a single constructor.`,
            codeLang: `Java (Immutable Record @ConfigurationProperties)`,
            code: `@Validated
@ConfigurationProperties(prefix = "app.payment")
public record PaymentProperties(
    @NotBlank String gatewayUrl,
    @DurationMin(millis = 100) Duration timeout,
    @Min(1) @Max(5) int maxRetries
) {}

// Register via @EnableConfigurationProperties(PaymentProperties.class)
// or @ConfigurationPropertiesScan on main app`,
            trap: `Follow-up Trap: "Can @Value resolve values inside static fields?" No—Spring injects after object construction on instance fields; static fields stay null.`
          }
        ]
      },
      {
        id: `mvc-rest`,
        num: `04`,
        title: `Spring MVC & REST APIs`,
        summary: `Spring MVC implements the Front Controller pattern centered on DispatcherServlet. Understanding every hop in the request pipeline—filters vs. interceptors, message converters, Bean Validation, and Boot 3.2's synchronous RestClient—unlocks clean, resilient API design.`,
        interactiveSchematic: {
          title: `Interactive DispatcherServlet Request Lifecycle (Click any stage)`,
          nodes: [
            { step: `01`, label: `Servlet FilterChain`, detail: `Runs BEFORE DispatcherServlet (e.g., Spring Security filters, MDC trace ID filter, CORS). Operates on raw HttpServletRequest/Response with no knowledge of Spring controllers.` },
            { step: `02`, label: `DispatcherServlet`, detail: `The Front Controller servlet mapped to "/". Coordinates handler lookup, execution, exception resolution, and response rendering.` },
            { step: `03`, label: `HandlerMapping`, detail: `RequestMappingHandlerMapping inspects @RequestMapping / @GetMapping metadata to find the matching Controller method (HandlerExecutionChain).` },
            { step: `04`, label: `HandlerInterceptor`, detail: `preHandle() runs after handler resolution but before controller invocation—ideal when you need HandlerMethod metadata (e.g., custom auth annotations).` },
            { step: `05`, label: `@RestController + @Valid`, detail: `HandlerAdapter binds @PathVariable, @RequestParam, and @RequestBody (via HttpMessageConverter), validates with Jakarta Bean Validation, and invokes your method.` },
            { step: `06`, label: `HttpMessageConverter`, detail: `MappingJackson2HttpMessageConverter serializes the returned Java record/DTO into JSON (or XML via Accept header Content Negotiation).` },
            { step: `07`, label: `ExceptionResolver`, detail: `If any step throws, HandlerExceptionResolver delegates to @RestControllerAdvice to produce an RFC 9457 ProblemDetail response.` }
          ]
        },
        referenceTable: {
          caption: `Outbound HTTP Clients in Spring Boot 3.x`,
          headers: [`Client`, `Concurrency Model`, `Status in Boot 3.2+`, `When to Choose`],
          rows: [
            [`RestClient`, `Synchronous / Blocking (Fluent API)`, `Recommended default`, `Standard MVC apps, especially paired with Java 21 Virtual Threads`],
            [`@HttpExchange`, `Declarative HTTP Interface`, `Recommended for clean SDKs`, `Backed by RestClient or WebClient; eliminates boilerplate URL assembly`],
            [`WebClient`, `Reactive / Non-blocking (Netty)`, `Recommended for WebFlux`, `Streaming SSE, reactive pipelines, or high-fan-out async calls`],
            [`RestTemplate`, `Synchronous / Blocking (Legacy)`, `Maintenance mode`, `Legacy codebases only; migrate new code to RestClient`]
          ]
        },
        questions: [
          {
            id: `mvc-1`,
            difficulty: `CORE`,
            q: `Walk through the DispatcherServlet request lifecycle and distinguish Servlet Filters from HandlerInterceptors.`,
            directAnswer: `Incoming HTTP requests pass through the Servlet FilterChain first, then enter DispatcherServlet. DispatcherServlet consults HandlerMapping to locate the Controller method, runs HandlerInterceptor.preHandle(), uses HandlerAdapter and HttpMessageConverter to deserialize the body and validate @Valid parameters, executes the controller, serializes the return value via HttpMessageConverter, and runs postHandle()/afterCompletion().`,
            deepDive: `Key boundary: Filters belong to the Jakarta Servlet specification and wrap the entire request before Spring MVC selects a controller—perfect for security, logging MDC, and compression. HandlerInterceptors belong to Spring MVC and receive the resolved HandlerMethod object, making them ideal for controller-specific cross-cutting concerns.`,
            codeLang: `Java (HandlerInterceptor vs. Filter)`,
            code: `@Component
public class TenantInterceptor implements HandlerInterceptor {
  @Override
  public boolean preHandle(HttpServletRequest req, HttpServletResponse res, Object handler) {
    if (handler instanceof HandlerMethod hm && hm.hasMethodAnnotation(RequireTenant.class)) {
      String tenant = req.getHeader("X-Tenant-Id");
      if (tenant == null || tenant.isBlank()) {
        res.setStatus(HttpStatus.BAD_REQUEST.value());
        return false; // Short-circuit before controller
      }
    }
    return true;
  }
}`,
            trap: `Follow-up Trap: "Why isn't postHandle() called if a controller throws an exception?" Because exception resolution occurs before postHandle(); cleanup logic like clearing ThreadLocals must always live in afterCompletion() (or filter finally blocks).`
          },
          {
            id: `mvc-2`,
            difficulty: `CORE`,
            q: `How do @Controller and @RestController differ, and how does Spring Boot perform Content Negotiation?`,
            directAnswer: `@RestController is a convenience stereotype combining @Controller and @ResponseBody, telling Spring to write return values directly to the HTTP response body via HttpMessageConverter rather than resolving an HTML view template (like Thymeleaf). Content Negotiation selects the serializer (JSON vs. XML) primarily by inspecting the request Accept header (or ?format= query param if configured).`,
            deepDive: `Spring Boot auto-configures Jackson (MappingJackson2HttpMessageConverter) for application/json. Adding jackson-dataformat-xml automatically enables application/xml negotiation without changing controller code.`,
            codeLang: `Java (REST Controller with DTO Validation & ResponseEntity)`,
            code: `@RestController
@RequestMapping("/api/v1/orders")
public class OrderController {

  @PostMapping
  public ResponseEntity<OrderResponse> create(@Valid @RequestBody CreateOrderRequest req) {
    OrderResponse created = orderService.create(req);
    URI location = ServletUriComponentsBuilder.fromCurrentRequest()
        .path("/{id}").buildAndExpand(created.id()).toUri();
    return ResponseEntity.created(location).body(created);
  }
}`,
            trap: `Follow-up Trap: "What is the difference between @Valid and @Validated?" @Valid (Jakarta) triggers nested object validation (@Valid on child fields); @Validated (Spring) enables validation groups (e.g., OnCreate.class vs. OnUpdate.class) and method-level validation on @Service classes.`
          },
          {
            id: `mvc-3`,
            difficulty: `SENIOR`,
            q: `How do RestClient and declarative @HttpExchange interfaces simplify outbound REST calls in Spring Boot 3.2+?`,
            directAnswer: `RestClient (introduced in Spring 6.1 / Boot 3.2) provides a modern, fluent synchronous API modeled after WebClient without requiring Project Reactor. Better yet, Spring 6 allows declarative HTTP interfaces using @HttpExchange, where you define a Java interface and Spring generates the proxy backed by RestClient.`,
            deepDive: `Always inject RestClient.Builder (auto-configured by Boot with Micrometer tracing and Jackson converters) rather than calling RestClient.create() directly, or you lose distributed trace propagation and custom ObjectMapper settings!`,
            codeLang: `Java (Boot 3.2+ RestClient & @HttpExchange)`,
            code: `public interface InventoryClient {
  @GetExchange("/api/inventory/{sku}")
  InventoryDto checkStock(@PathVariable String sku);
}

@Configuration
public class ClientConfig {
  @Bean
  InventoryClient inventoryClient(RestClient.Builder builder) {
    RestClient restClient = builder.baseUrl("https://inventory.internal").build();
    HttpServiceProxyFactory factory = HttpServiceProxyFactory
        .builderFor(RestClientAdapter.create(restClient)).build();
    return factory.createClient(InventoryClient.class);
  }
}`,
            trap: `Follow-up Trap: "Why inject RestClient.Builder instead of new RestClient()?" Because Spring Boot's ObservationRestClientCustomizer only instruments builders created by the container—instantiating manually silently breaks OpenTelemetry trace headers.`
          },
          {
            id: `mvc-4`,
            difficulty: `SENIOR`,
            q: `How do you design idempotent POST endpoints and choose between Offset and Keyset (Cursor) pagination?`,
            directAnswer: `POST is not inherently idempotent, so clients send an Idempotency-Key header (UUID). The server stores the key + request hash in Redis/DB (with a unique constraint) inside the transaction and returns the cached response on retries. For pagination, Offset (Pageable) is easy for small datasets but degrades at high offsets (OFFSET 100000 scans and discards rows) and suffers page drift; Keyset/Cursor pagination uses WHERE id > :cursor LIMIT :size for O(1) indexed seeks.`,
            deepDive: `When using Spring Data Pageable, returning Slice<T> instead of Page<T> skips the expensive SELECT COUNT(*) query, which is often a huge win for infinite-scroll feeds.`,
            codeLang: `Java (Idempotency Key & Keyset Pagination)`,
            code: `@PostMapping("/payments")
public ResponseEntity<PaymentDto> charge(
    @RequestHeader("Idempotency-Key") String idempotencyKey,
    @Valid @RequestBody ChargeRequest body) {
  return ResponseEntity.ok(paymentService.executeIdempotent(idempotencyKey, body));
}

// Keyset query avoids OFFSET scan cost:
@GetMapping("/events")
public List<EventDto> listEvents(@RequestParam(defaultValue = "0") long afterId,
                                 @RequestParam(defaultValue = "50") int limit) {
  return eventRepo.findTop50ByIdGreaterThanOrderByIdAsc(afterId);
}`,
            trap: `Follow-up Trap: "What if two concurrent requests arrive simultaneously with the same Idempotency-Key?" Use an atomic INSERT ... ON CONFLICT DO NOTHING (or Redis SETNX lock) so the second request returns 409 Conflict / waits rather than executing twice.`
          }
        ]
      },
      {
        id: `data-jpa`,
        num: `05`,
        title: `Spring Data JPA & Persistence`,
        summary: `Spring Data JPA accelerates repository development, but ORM abstractions leak heavily under production load. Interviewers focus on N+1 query elimination, AOP @Transactional proxy traps, entity lifecycle dirty checking, and optimistic vs. pessimistic locking.`,
        referenceTable: {
          caption: `@Transactional Propagation Modes`,
          headers: [`Propagation`, `Behavior When Caller Has Active Tx`, `Behavior When No Active Tx`, `Common Use Case`],
          rows: [
            [`REQUIRED (default)`, `Joins existing transaction`, `Creates new transaction`, `Standard service-layer operations`],
            [`REQUIRES_NEW`, `Suspends outer tx, starts independent tx`, `Creates new transaction`, `Audit logs that must commit even if outer tx rolls back`],
            [`MANDATORY`, `Joins existing transaction`, `Throws IllegalTransactionStateException`, `Internal helper methods that must never run outside a tx`],
            [`SUPPORTS`, `Joins existing transaction`, `Executes non-transactionally`, `Read-only queries tolerant of non-tx execution`],
            [`NOT_SUPPORTED`, `Suspends outer tx, runs non-tx`, `Executes non-transactionally`, `Long external HTTP/file I/O inside a service method`]
          ]
        },
        questions: [
          {
            id: `jpa-1`,
            difficulty: `SENIOR`,
            q: `What is the N+1 query problem in JPA/Hibernate, and how do JOIN FETCH, @EntityGraph, and @BatchSize solve it?`,
            directAnswer: `The N+1 problem happens when 1 query fetches N parent entities (e.g., 50 Orders) and iterating over a LAZY @OneToMany collection (order.getItems()) triggers N additional SELECT queries—51 total round trips. Solve it with JPQL JOIN FETCH or @EntityGraph for single-collection joins, or @BatchSize / hibernate.default_batch_fetch_size for batched IN-clauses when paginating.`,
            deepDive: `Critical production trap: NEVER combine JOIN FETCH on a collection (@OneToMany) with Pageable pagination! Hibernate cannot apply SQL LIMIT safely across joined child rows, so it logs HHH90003004 ("firstResult/maxResults specified with collection fetch; applying in memory"), loads the entire table into JVM heap, and paginates in memory! Instead, paginate parent IDs first, then fetch children with WHERE o.id IN :ids.`,
            codeLang: `Java (@EntityGraph & Two-Step Paginated Fetch)`,
            code: `public interface OrderRepository extends JpaRepository<Order, Long> {

  // Option A: Non-paginated fetch with @EntityGraph
  @EntityGraph(attributePaths = {"items", "customer"})
  List<Order> findByStatus(OrderStatus status);

  // Option B: Safe pagination (Step 1: paginate IDs only; Step 2: fetch graph)
  @Query("SELECT o.id FROM Order o WHERE o.status = :status")
  Page<Long> findOrderIdsByStatus(OrderStatus status, Pageable pageable);

  @EntityGraph(attributePaths = {"items"})
  List<Order> findByIdIn(List<Long> ids);
}`,
            trap: `Follow-up Trap: "Why is spring.jpa.open-in-view=true dangerous in production?" Open Session in View (OSIV, enabled by default!) keeps the database connection checked out from HikariCP throughout JSON serialization/view rendering, exhausting the connection pool under slow clients. Set spring.jpa.open-in-view: false and map DTOs inside @Transactional.`
          },
          {
            id: `jpa-2`,
            difficulty: `SENIOR`,
            q: `How does @Transactional work under the hood, and what are the classic traps (self-invocation, checked exceptions, readOnly)?`,
            directAnswer: `@Transactional creates a Spring AOP proxy around the bean. External callers hit the proxy, which opens a transaction via PlatformTransactionManager, runs the method, and commits or rolls back. The three classic traps are: (1) Self-invocation (this.innerMethod() bypasses the proxy completely), (2) Checked exceptions (by default, Spring ONLY rolls back on unchecked RuntimeException/Error unless rollbackFor = Exception.class is set), and (3) Applying @Transactional to private methods.`,
            deepDive: `Setting @Transactional(readOnly = true) on query methods is a major optimization: Hibernate skips dirty-checking snapshots (FlushMode.MANUAL), and read-write DataSource routers can route queries to read replicas.`,
            codeLang: `Java (@Transactional Traps & Proper Configuration)`,
            code: `@Service
public class TransferService {

  // TRAP: Calling this.debit() from another method in TransferService bypasses proxy!
  // FIX: Extract debit() into AccountLedgerService or inject self/TransactionTemplate.

  @Transactional(rollbackFor = InsufficientFundsCheckedException.class)
  public void transfer(Long fromId, Long toId, BigDecimal amount)
      throws InsufficientFundsCheckedException {
    // ...
  }

  @Transactional(readOnly = true)
  public AccountSummaryDto getSummary(Long id) {
    return repo.findSummaryById(id); // No dirty-checking snapshot allocated
  }
}`,
            trap: `Follow-up Trap: "What happens if a method calls another bean with REQUIRES_NEW and that inner transaction rolls back, while the outer catches the exception?" Wait: if the inner method throws out of its proxy, it marks its own tx rollback-only; if the outer catches it without rethrowing, outer can still commit—unless they share the SAME physical transaction (REQUIRED), in which case Spring marks the shared transaction rollback-only and throws UnexpectedRollbackException on commit!`
          },
          {
            id: `jpa-3`,
            difficulty: `CORE`,
            q: `Explain the JPA Entity Lifecycle and how Dirty Checking works—and why equals()/hashCode() matter for Entities.`,
            directAnswer: `An entity transitions through four states: Transient (new object, not tracked), Managed (attached to the Persistence Context / EntityManager), Detached (EntityManager closed or clear() called), and Removed (scheduled for DELETE). While Managed, Hibernate compares the entity's current fields against an initial snapshot at flush/commit time (Dirty Checking) and automatically generates UPDATE SQL without calling save().`,
            deepDive: `From the Java Refresher Checklist: HashSet/HashMap rely on stable equals() and hashCode(). If a JPA entity uses an auto-generated @Id in equals()/hashCode(), its hashCode changes after persist() assigns the ID—breaking HashSet lookups! Best practice: use a natural business key (e.g., UUID assigned on construction) or compare class equality with constant hashCode() for generated IDs.`,
            codeLang: `Java (Dirty Checking & Safe Entity equals/hashCode)`,
            code: `@Entity
public class Invoice {
  @Id @GeneratedValue(strategy = GenerationType.IDENTITY)
  private Long id;

  @Override
  public boolean equals(Object o) {
    if (this == o) return true;
    if (!(o instanceof Invoice other)) return false;
    return id != null && id.equals(other.id);
  }

  @Override
  public int hashCode() {
    return getClass().hashCode(); // Stable across Transient -> Managed transitions
  }
}`,
            trap: `Follow-up Trap: "Does repository.save(entity) always execute an INSERT?" No—SimpleJpaRepository checks entityInformation.isNew(entity). If the ID is non-null, it calls em.merge(), which executes a SELECT first! Implement Persistable<ID> for client-assigned UUIDs to avoid the extra SELECT.`
          },
          {
            id: `jpa-4`,
            difficulty: `ARCHITECT`,
            q: `When do you choose Optimistic Locking (@Version) vs. Pessimistic Locking (PESSIMISTIC_WRITE)?`,
            directAnswer: `Optimistic Locking (@Version) assumes conflicts are rare: it appends WHERE version = ? to the UPDATE and throws OptimisticLockingFailureException if another transaction modified the row concurrently—ideal for web forms and low-contention updates. Pessimistic Locking issues SELECT ... FOR UPDATE, locking the database row until commit—essential for high-contention inventory/wallet balances where retry loops would thrash.`,
            deepDive: `Always combine Pessimistic Locking with a lock timeout hint (@QueryHints(@QueryHint(name = "jakarta.persistence.lock.timeout", value = "3000"))) and consistent lock ordering (e.g., sort account IDs ascending before locking two accounts in a transfer) to prevent database deadlocks.`,
            codeLang: `Java (Optimistic @Version vs. Pessimistic Lock)`,
            code: `// 1. Optimistic Locking on Entity
@Entity
public class Product {
  @Id private Long id;
  private int stock;
  @Version private Long version; // Auto-incremented on each UPDATE
}

// 2. Pessimistic Write Lock on Repository
public interface WalletRepository extends JpaRepository<Wallet, Long> {
  @Lock(LockModeType.PESSIMISTIC_WRITE)
  @Query("SELECT w FROM Wallet w WHERE w.id = :id")
  Optional<Wallet> findByIdForUpdate(Long id);
}`,
            trap: `Follow-up Trap: "What happens if you use @Retryable on an OptimisticLockingFailureException?" Ensure @Retryable wraps OUTSIDE @Transactional (not inside it), so each retry starts a fresh transaction and reads the latest @Version.`
          }
        ]
      },
      {
        id: `security-jwt`,
        num: `06`,
        title: `Spring Security & JWT`,
        summary: `Spring Security 6 (bundled in Spring Boot 3) removed WebSecurityConfigurerAdapter in favor of SecurityFilterChain beans and lambda DSL. Stateless JWT architectures require careful handling of OncePerRequestFilter, SecurityContextHolder, password hashing, and 401/403 boundaries.`,
        interactiveSchematic: {
          title: `Interactive Spring Security 6 JWT Filter Flow (Click any node)`,
          nodes: [
            { step: `01`, label: `DelegatingFilterProxy`, detail: `Servlet container bridge that delegates incoming requests from Tomcat's filter chain into the Spring-managed FilterChainProxy bean.` },
            { step: `02`, label: `SecurityFilterChain`, detail: `Ordered chain of security filters matched by URL pattern (CorsFilter -> CsrfFilter -> JwtAuthFilter -> AuthorizationFilter).` },
            { step: `03`, label: `JwtAuthFilter (OncePerRequestFilter)`, detail: `Extracts Bearer token, verifies signature & expiry, builds UsernamePasswordAuthenticationToken, and sets SecurityContextHolder.getContext().` },
            { step: `04`, label: `AuthorizationFilter`, detail: `Evaluates requestMatchers rules (e.g., .requestMatchers("/api/admin/**").hasRole("ADMIN")) using the populated Authentication.` },
            { step: `05`, label: `@PreAuthorize (Method Security)`, detail: `AOP interceptor enabled via @EnableMethodSecurity checks fine-grained SpEL rules like #userId == authentication.principal.id.` },
            { step: `06`, label: `401 vs. 403 Handlers`, detail: `Unauthenticated requests trigger AuthenticationEntryPoint (401); authenticated users lacking roles trigger AccessDeniedHandler (403).` }
          ]
        },
        questions: [
          {
            id: `sec-1`,
            difficulty: `CORE`,
            q: `How does SecurityFilterChain configuration work in Spring Security 6 / Spring Boot 3, and what replaced authorizeRequests()?`,
            directAnswer: `WebSecurityConfigurerAdapter was removed in Spring Security 6. You now expose a @Bean SecurityFilterChain using HttpSecurity's lambda DSL, disable sessions with SessionCreationPolicy.STATELESS for REST APIs, and use authorizeHttpRequests() instead of the deprecated authorizeRequests().`,
            deepDive: `authorizeHttpRequests() uses AuthorizationManager instead of AccessDecisionManager, offering faster evaluation and clearer defaults. Also note: use requestMatchers() instead of antMatchers()/mvcMatchers(), which were removed in Security 6.`,
            codeLang: `Java (Spring Security 6 Stateless SecurityFilterChain)`,
            code: `@Configuration
@EnableMethodSecurity
public class SecurityConfig {

  @Bean
  public SecurityFilterChain securityFilterChain(HttpSecurity http, JwtAuthFilter jwtFilter)
      throws Exception {
    return http
        .csrf(AbstractHttpConfigurer::disable)
        .cors(Customizer.withDefaults())
        .sessionManagement(sm -> sm.sessionCreationPolicy(SessionCreationPolicy.STATELESS))
        .authorizeHttpRequests(auth -> auth
            .requestMatchers("/api/auth/**", "/actuator/health/**").permitAll()
            .requestMatchers("/api/admin/**").hasRole("ADMIN")
            .anyRequest().authenticated())
        .addFilterBefore(jwtFilter, UsernamePasswordAuthenticationFilter.class)
        .build();
  }

  @Bean
  public PasswordEncoder passwordEncoder() {
    return new BCryptPasswordEncoder(12);
  }
}`,
            trap: `Follow-up Trap: "Why does .hasRole("ADMIN") expect 'ROLE_ADMIN' in GrantedAuthority?" Spring automatically prefixes ROLE_ in hasRole(), whereas hasAuthority("ROLE_ADMIN") checks the exact string.`
          },
          {
            id: `sec-2`,
            difficulty: `SENIOR`,
            q: `How do you implement JWT verification safely using OncePerRequestFilter, and why must you avoid storing secrets or mutable state in the filter?`,
            directAnswer: `Extend OncePerRequestFilter so your JWT check runs strictly once per request (even across servlet forwards/error dispatches). Extract the Authorization: Bearer token, verify signature, issuer, and expiration, construct an Authentication object, and populate SecurityContextHolder.createEmptyContext(). Never store per-request user fields on the singleton filter instance.`,
            deepDive: `In Spring Security 6, populating a fresh SecurityContext via SecurityContextHolder.createEmptyContext() before calling SecurityContextHolder.setContext(context) prevents race conditions across async threads. Always clear or avoid leaking context across pooled threads (SecurityContextHolderFilter clears it after the request finishes).`,
            codeLang: `Java (OncePerRequestFilter for Stateless JWT)`,
            code: `@Component
public class JwtAuthFilter extends OncePerRequestFilter {
  private final JwtDecoder jwtDecoder;

  public JwtAuthFilter(JwtDecoder jwtDecoder) { this.jwtDecoder = jwtDecoder; }

  @Override
  protected void doFilterInternal(HttpServletRequest req, HttpServletResponse res,
                                  FilterChain chain) throws ServletException, IOException {
    String header = req.getHeader(HttpHeaders.AUTHORIZATION);
    if (header != null && header.startsWith("Bearer ")) {
      String token = header.substring(7);
      Jwt jwt = jwtDecoder.decode(token); // Validates signature & exp
      var authorities = extractAuthorities(jwt);
      var auth = new UsernamePasswordAuthenticationToken(jwt.getSubject(), null, authorities);
      SecurityContext ctx = SecurityContextHolder.createEmptyContext();
      ctx.setAuthentication(auth);
      SecurityContextHolder.setContext(ctx);
    }
    chain.doFilter(req, res);
  }
}`,
            trap: `Follow-up Trap: "How do you revoke a stateless JWT before expiration (e.g., user logs out or account is compromised)?" Short-lived access tokens (5–15 min) + stateful refresh tokens in Redis/DB, or a Redis token-denylist keyed by JWT jti claim with TTL matching remaining token lifetime.`
          },
          {
            id: `sec-3`,
            difficulty: `SENIOR`,
            q: `When is it safe to disable CSRF, and how do CORS and CSRF interact?`,
            directAnswer: `Disabling CSRF is safe ONLY when the API is purely stateless and authenticates exclusively via non-cookie headers like Authorization: Bearer <JWT> (which browsers never attach automatically on cross-site requests). If you store JWTs in HttpOnly cookies, you MUST keep CSRF protection enabled (e.g., CookieCsrfTokenRepository). CORS controls which browser origins can read responses; it does not prevent state-changing CSRF POSTs by itself.`,
            deepDive: `When configuring CORS in Spring Security, configure a CorsConfigurationSource bean and call .cors(Customizer.withDefaults()) inside SecurityFilterChain so CorsFilter runs BEFORE authentication filters—otherwise browser preflight OPTIONS requests (which omit Authorization headers) will be rejected with 401!`,
            codeLang: `Java (CorsConfigurationSource Bean)`,
            code: `@Bean
public CorsConfigurationSource corsConfigurationSource() {
  CorsConfiguration cfg = new CorsConfiguration();
  cfg.setAllowedOrigins(List.of("https://app.example.com"));
  cfg.setAllowedMethods(List.of("GET", "POST", "PUT", "DELETE", "OPTIONS"));
  cfg.setAllowedHeaders(List.of("Authorization", "Content-Type"));
  cfg.setAllowCredentials(false); // true only if cookies/credentials used with explicit origins
  UrlBasedCorsConfigurationSource source = new UrlBasedCorsConfigurationSource();
  source.registerCorsConfiguration("/api/**", cfg);
  return source;
}`,
            trap: `Follow-up Trap: "Can you use allowedOrigins('*') together with allowCredentials(true)?" No—browsers and Spring Security reject that combination; use allowedOriginPatterns if wildcard subdomains are needed.`
          }
        ]
      },
      {
        id: `exception-handling`,
        num: `07`,
        title: `Global Exception Handling`,
        summary: `Consistent error payloads prevent leaking stack traces while giving API consumers machine-readable diagnostics. Spring Boot 3 / Spring 6 elevates RFC 9457 ProblemDetail as a first-class standard alongside @RestControllerAdvice.`,
        referenceTable: {
          caption: `Spring Boot Error Handling Mechanisms`,
          headers: [`Mechanism`, `Scope`, `Output Format`, `Best Used For`],
          rows: [
            [`@RestControllerAdvice + @ExceptionHandler`, `All @RestController beans`, `Custom DTO or ProblemDetail`, `Domain exceptions, validation errors, uniform API error schema`],
            [`ResponseEntityExceptionHandler`, `Base class for @RestControllerAdvice`, `RFC 9457 ProblemDetail`, `Extending Spring's built-in MVC exception handling`],
            [`ResponseStatusException`, `Per-throw inline exception`, `BasicErrorController / ProblemDetail`, `Quick prototyping; avoid for complex domain error codes`],
            [`AuthenticationEntryPoint / AccessDeniedHandler`, `Spring Security FilterChain`, `Custom JSON / ProblemDetail`, `401 and 403 thrown before DispatcherServlet`]
          ]
        },
        questions: [
          {
            id: `eh-1`,
            difficulty: `CORE`,
            q: `How do @RestControllerAdvice and @ExceptionHandler centralize error handling, and how does handler precedence work?`,
            directAnswer: `@RestControllerAdvice combines @ControllerAdvice and @ResponseBody to intercept exceptions bubbling out of any @RestController. Spring selects the most specific @ExceptionHandler matching the thrown exception type (e.g., OrderNotFoundException beats generic RuntimeException). Local @ExceptionHandler methods inside a controller override global advice.`,
            deepDive: `You can scope @RestControllerAdvice(basePackages = "com.acme.orders.api") or annotations to separate error formatting for public REST endpoints vs. internal webhooks. Always log unexpected 5xx exceptions with trace/correlation IDs without returning stack traces to the client.`,
            codeLang: `Java (@RestControllerAdvice with Specific & Fallback Handlers)`,
            code: `@RestControllerAdvice
public class GlobalExceptionHandler extends ResponseEntityExceptionHandler {

  @ExceptionHandler(OrderNotFoundException.class)
  public ProblemDetail handleOrderNotFound(OrderNotFoundException ex) {
    ProblemDetail pd = ProblemDetail.forStatusAndDetail(HttpStatus.NOT_FOUND, ex.getMessage());
    pd.setTitle("Order Not Found");
    pd.setType(URI.create("https://api.example.com/errors/order-not-found"));
    pd.setProperty("orderId", ex.getOrderId());
    return pd;
  }
}`,
            trap: `Follow-up Trap: "What if two @RestControllerAdvice classes define handlers for the same exception?" Order them deterministically with @Order(Ordered.HIGHEST_PRECEDENCE).`
          },
          {
            id: `eh-2`,
            difficulty: `SENIOR`,
            q: `How does Spring Boot 3's built-in RFC 9457 ProblemDetail work, especially for Bean Validation errors?`,
            directAnswer: `Spring 6 introduced org.springframework.http.ProblemDetail implementing RFC 9457 (formerly RFC 7807) with standard fields: type, title, status, detail, instance, plus an extensible properties map. Enabling spring.mvc.problemdetails.enabled=true causes Spring's ResponseEntityExceptionHandler to return application/problem+json automatically for built-in MVC errors.`,
            deepDive: `For @Valid failures (MethodArgumentNotValidException), override handleMethodArgumentNotValid inside your ResponseEntityExceptionHandler subclass to attach a structured fieldErrors map onto ProblemDetail.setProperty("errors", fieldErrors) so frontend forms can highlight exact invalid inputs.`,
            codeLang: `Java (Customizing MethodArgumentNotValidException with ProblemDetail)`,
            code: `@Override
protected ResponseEntity<Object> handleMethodArgumentNotValid(
    MethodArgumentNotValidException ex, HttpHeaders headers,
    HttpStatusCode status, WebRequest request) {

  ProblemDetail pd = ProblemDetail.forStatusAndDetail(
      HttpStatus.BAD_REQUEST, "Request validation failed");
  pd.setTitle("Validation Error");

  Map<String, String> fieldErrors = ex.getBindingResult().getFieldErrors().stream()
      .collect(Collectors.toMap(
          FieldError::getField,
          err -> Optional.ofNullable(err.getDefaultMessage()).orElse("Invalid value"),
          (a, b) -> a));
  pd.setProperty("fieldErrors", fieldErrors);
  return ResponseEntity.badRequest().body(pd);
}`,
            trap: `Follow-up Trap: "What is the Content-Type header returned for ProblemDetail?" application/problem+json—make sure API gateways and client SDKs recognize it alongside application/json.`
          },
          {
            id: `eh-3`,
            difficulty: `SENIOR`,
            q: `Why doesn't @RestControllerAdvice catch 401/403 exceptions thrown by Spring Security filters, and how do you unify them?`,
            directAnswer: `Spring Security's FilterChain executes BEFORE DispatcherServlet! Because @RestControllerAdvice is a Spring MVC HandlerExceptionResolver inside DispatcherServlet, it never sees AuthenticationException or AccessDeniedException thrown in filters. To unify error formatting, delegate AuthenticationEntryPoint and AccessDeniedHandler to HandlerExceptionResolver.`,
            deepDive: `Injecting @Qualifier("handlerExceptionResolver") into your custom AuthenticationEntryPoint lets you call resolver.resolveException(request, response, null, authException), routing filter-level security errors cleanly into your @RestControllerAdvice!`,
            codeLang: `Java (Delegating Security 401/403 to @RestControllerAdvice)`,
            code: `@Component
public class DelegatingAuthEntryPoint implements AuthenticationEntryPoint {
  private final HandlerExceptionResolver resolver;

  public DelegatingAuthEntryPoint(
      @Qualifier("handlerExceptionResolver") HandlerExceptionResolver resolver) {
    this.resolver = resolver;
  }

  @Override
  public void commence(HttpServletRequest req, HttpServletResponse res,
                       AuthenticationException ex) {
    resolver.resolveException(req, res, null, ex);
  }
}`,
            trap: `Follow-up Trap: "Note the difference between filter-level AccessDeniedException and method-level @PreAuthorize AccessDeniedException!" @PreAuthorize runs inside the MVC call stack, so @RestControllerAdvice catches it unless ExceptionTranslationFilter intercepts it first—configuring both guarantees consistent ProblemDetail output.`
          }
        ]
      },
      {
        id: `actuator-observability`,
        num: `08`,
        title: `Actuator & Observability`,
        summary: `Production Spring Boot services need health probes for orchestrators, dimensional metrics via Micrometer, and distributed tracing across async/HTTP boundaries. Spring Boot 3 unified metrics and tracing under the Micrometer Observation API.`,
        referenceTable: {
          caption: `Essential Actuator Endpoints & Kubernetes Mapping`,
          headers: [`Endpoint`, `Default Web Exposure`, `Kubernetes / Ops Role`, `Key Configuration`],
          rows: [
            [`/actuator/health`, `Exposed (summary)`, `Overall aggregate health`, `management.endpoint.health.show-details=when_authorized`],
            [`/actuator/health/liveness`, `Enabled on K8s (or probe flag)`, `LivenessProbe (restart pod if broken)`, `management.endpoint.health.probes.enabled=true`],
            [`/actuator/health/readiness`, `Enabled on K8s (or probe flag)`, `ReadinessProbe (remove from Service LB)`, `Checks DB/Redis/Graceful shutdown state`],
            [`/actuator/prometheus`, `Opt-in`, `Prometheus scrape target`, `Requires micrometer-registry-prometheus`],
            [`/actuator/metrics`, `Opt-in`, `Inspect individual Micrometer meters`, `Never expose publicly without auth/separate port`]
          ]
        },
        questions: [
          {
            id: `ao-1`,
            difficulty: `CORE`,
            q: `How do Liveness and Readiness probes differ in Spring Boot Actuator for Kubernetes deployments?`,
            directAnswer: `Liveness (/actuator/health/liveness) tracks LivenessState (CORRECT vs. BROKEN)—if it fails, Kubernetes restarts the container. Readiness (/actuator/health/readiness) tracks ReadinessState (ACCEPTING_TRAFFIC vs. REFUSING_TRAFFIC)—if it fails, Kubernetes stops sending traffic to the pod without restarting it. Never wire external database checks into the Liveness probe!`,
            deepDive: `Why keep DB/Kafka checks out of Liveness? If your shared PostgreSQL instance blips for 10 seconds and Liveness fails, Kubernetes will restart EVERY microservice pod simultaneously, triggering a cascading thundering-herd outage when the DB recovers. Put downstream dependencies in Readiness (custom HealthIndicators or groups) and keep Liveness strictly for internal JVM health.`,
            codeLang: `YAML (Actuator Probes & Dedicated Management Port)`,
            code: `management:
  server:
    port: 8081 # Isolate actuator traffic from public port 8080
  endpoints:
    web:
      exposure:
        include: health,info,prometheus,metrics
  endpoint:
    health:
      probes:
        enabled: true
      group:
        readiness:
          include: readinessState,db,redis`,
            trap: `Follow-up Trap: "What happens to ReadinessState during graceful shutdown?" Spring Boot immediately flips ReadinessState to REFUSING_TRAFFIC so Kubernetes drains endpoints while in-flight requests finish.`
          },
          {
            id: `ao-2`,
            difficulty: `SENIOR`,
            q: `How does Spring Boot 3's Micrometer Observation API unify metrics and distributed tracing (replacing Spring Cloud Sleuth)?`,
            directAnswer: `Spring Cloud Sleuth is retired for Boot 3. Its tracing abstraction moved into Micrometer Tracing + the Observation API. Instrumenting a block once with Observation.createNotStarted("order.checkout", registry).observe(...) automatically produces BOTH a Micrometer Timer metric (latency/count) AND a distributed Span (propagated via W3C traceparent headers to OpenTelemetry/Zipkin).`,
            deepDive: `To correlate logs across microservices automatically, include micrometer-tracing-bridge-otel and add %5p [\${spring.application.name:},%X{traceId:-},%X{spanId:-}] to logging.pattern.level (or use structured JSON logging in Boot 3.4+).`,
            codeLang: `Java (Micrometer Observation API + Custom Counter)`,
            code: `@Service
public class CheckoutService {
  private final ObservationRegistry observationRegistry;
  private final Counter orderCounter;

  public CheckoutService(ObservationRegistry observationRegistry, MeterRegistry meters) {
    this.observationRegistry = observationRegistry;
    this.orderCounter = Counter.builder("orders.completed")
        .tag("channel", "web")
        .description("Total completed orders")
        .register(meters);
  }

  public OrderDto placeOrder(OrderRequest req) {
    return Observation.createNotStarted("checkout.placeOrder", observationRegistry)
        .lowCardinalityKeyValue("tier", req.tier()) // Safe for metric tags
        .observe(() -> {
          OrderDto result = executeCheckout(req);
          orderCounter.increment();
          return result;
        });
  }
}`,
            trap: `Follow-up Trap: "What is a High-Cardinality Metric Tag mistake?" Putting userId, orderId, or traceId as a Micrometer metric tag! Unbounded tag values explode time-series memory in Prometheus. Put high-cardinality IDs on Trace Spans (highCardinalityKeyValue), never on metric tags (lowCardinalityKeyValue).`
          },
          {
            id: `ao-3`,
            difficulty: `ARCHITECT`,
            q: `How do you build a custom HealthIndicator and prevent slow downstream checks from stalling probes?`,
            directAnswer: `Implement HealthIndicator (returning Health.up()/down() with details) and register it as a Spring @Component. To prevent a hanging third-party dependency from timing out Kubernetes probe checks, enforce strict short timeouts on the probe check or cache the latest health status asynchronously.`,
            deepDive: `In Kubernetes, if /actuator/health/readiness takes longer than the probe's timeoutSeconds (often 1–2s), kubelet marks the pod unready. Keep HealthIndicator calls lightweight and bounded by timeouts.`,
            codeLang: `Java (Custom HealthIndicator)`,
            code: `@Component
public class PaymentGatewayHealthIndicator implements HealthIndicator {
  private final PaymentClient client;

  public PaymentGatewayHealthIndicator(PaymentClient client) { this.client = client; }

  @Override
  public Health health() {
    try {
      boolean reachable = client.pingWithinMillis(500);
      return reachable
          ? Health.up().withDetail("gateway", "reachable").build()
          : Health.down().withDetail("gateway", "ping-failed").build();
    } catch (Exception ex) {
      return Health.down(ex).build();
    }
  }
}`,
            trap: `Follow-up Trap: "Should /actuator/env or /actuator/heapdump ever be exposed without authentication?" Never—they can leak secrets, API keys, and PII from heap memory. Isolate on an internal management port and require ADMIN auth.`
          }
        ]
      },
      {
        id: `microservices-cloud`,
        num: `09`,
        title: `Microservices & Spring Cloud`,
        summary: `Distributed Spring Boot systems must handle partial network failures, dynamic service discovery, edge routing, and eventual data consistency without brittle 2-phase commits. Spring Cloud Gateway, Resilience4j, and the Transactional Outbox pattern are core architectural staples.`,
        referenceTable: {
          caption: `Resilience4j Fault-Tolerance Patterns`,
          headers: [`Pattern`, `Mechanism`, `Prevents`, `Key Config Metric`],
          rows: [
            [`Circuit Breaker`, `Trips OPEN after failure threshold; tests recovery in HALF_OPEN`, `Cascading failures & wasted threads on dead downstreams`, `failureRateThreshold, waitDurationInOpenState`],
            [`Retry`, `Re-attempts transient failures with exponential backoff + jitter`, `Temporary network/pod restart blips`, `maxAttempts, waitDuration, randomizedWaitFactor`],
            [`Bulkhead`, `Limits max concurrent calls (Semaphore or ThreadPool)`, `One slow endpoint exhausting all threads`, `maxConcurrentCalls`],
            [`Rate Limiter`, `Caps requests per refresh period`, `Upstream overload / noisy-neighbor spikes`, `limitForPeriod, limitRefreshPeriod`],
            [`TimeLimiter`, `Cancels async calls exceeding deadline`, `Unbounded socket hangs`, `timeoutDuration`]
          ]
        },
        questions: [
          {
            id: `mc-1`,
            difficulty: `SENIOR`,
            q: `How does Spring Cloud Gateway route requests, and what is the difference between Gateway WebFlux (Netty) and Gateway Server WebMVC?`,
            directAnswer: `Spring Cloud Gateway acts as a reverse proxy built around Routes, Predicates (matching path, header, method), and Filters (modifying headers, stripping prefixes, rate limiting, circuit breaking). Classic Spring Cloud Gateway runs on non-blocking Netty/WebFlux for high I/O concurrency; Spring Cloud Gateway Server WebMVC (introduced in Spring Cloud 2023.0 / Boot 3.2) runs on Tomcat and pairs seamlessly with Java 21 Virtual Threads.`,
            deepDive: `Because classic WebFlux Gateway is reactive, you MUST NOT include spring-boot-starter-web on its classpath or make blocking JDBC calls inside custom GatewayFilters (which would block Netty's small event-loop threads).`,
            codeLang: `YAML (Spring Cloud Gateway Route with Resilience4j & Rate Limit)`,
            code: `spring:
  cloud:
    gateway:
      routes:
        - id: order-service
          uri: lb://order-service   # Resolved via Service Discovery (Eureka / K8s)
          predicates:
            - Path=/api/orders/**
          filters:
            - StripPrefix=1
            - name: CircuitBreaker
              args:
                name: orderServiceCB
                fallbackUri: forward:/fallback/orders`,
            trap: `Follow-up Trap: "Do you still need Eureka for service discovery on Kubernetes?" Often no—Kubernetes Services + CoreDNS provide native discovery and load balancing (spring-cloud-kubernetes), eliminating Eureka server operational overhead.`
          },
          {
            id: `mc-2`,
            difficulty: `SENIOR`,
            q: `How does a Resilience4j Circuit Breaker transition between states, and how do you prevent retry storms?`,
            directAnswer: `A Circuit Breaker starts CLOSED. It records outcomes in a sliding window (count-based or time-based). If failure rate exceeds failureRateThreshold (e.g., 50%), it trips OPEN—failing fast immediately (CallNotPermittedException) without hitting the struggling downstream. After waitDurationInOpenState, it enters HALF_OPEN, permitting a small number of probe calls to decide whether to close or re-open.`,
            deepDive: `To prevent Retry Storms: (1) Only retry idempotent operations (GET, or POST with Idempotency-Key), (2) Always use exponential backoff WITH random jitter so clients don't synchronize retries, and (3) Configure aspect order so Retry wraps INSIDE CircuitBreaker or avoids retrying CallNotPermittedException!`,
            codeLang: `Java (Resilience4j CircuitBreaker + Retry with Fallback)`,
            code: `@Service
public class PricingClient {

  @CircuitBreaker(name = "pricingService", fallbackMethod = "defaultPrice")
  @Retry(name = "pricingService")
  public PriceDto fetchPrice(String sku) {
    return restClient.get().uri("/prices/{sku}", sku).retrieve().body(PriceDto.class);
  }

  // Fallback signature must match return type + Throwable parameter
  private PriceDto defaultPrice(String sku, Throwable ex) {
    return new PriceDto(sku, BigDecimal.ZERO, true); // degraded cached/fallback response
  }
}`,
            trap: `Follow-up Trap: "Why does @Retry + @CircuitBreaker sometimes behave backwards?" Check Resilience4j's default aspect order! By default, Retry has lower priority (wraps outer) than CircuitBreaker, meaning 3 retries happen against an OPEN breaker unless you ignore CallNotPermittedException in retry config.`
          },
          {
            id: `mc-3`,
            difficulty: `ARCHITECT`,
            q: `How do you solve the "dual-write problem" and keep data consistent across microservices without 2-Phase Commit?`,
            directAnswer: `Never write to your local database and publish to Kafka/RabbitMQ in separate non-atomic calls—if the broker write fails after DB commit (or vice versa), state diverges. Use the Transactional Outbox Pattern: persist your domain entity AND an OutboxEvent row inside the SAME local ACID @Transactional commit, then have a Debezium CDC connector or polling relay publish the outbox event reliably at-least-once.`,
            deepDive: `Across multi-service workflows, pair the Outbox pattern with the Saga Pattern (Choreography via domain events for simple flows, or Orchestration via a state machine for complex rollbacks with compensating transactions) and idempotent consumers (tracking processed eventId in a deduplication table).`,
            codeLang: `Java (Transactional Outbox Pattern inside Single ACID Tx)`,
            code: `@Service
public class OrderPlacementService {
  private final OrderRepository orders;
  private final OutboxRepository outbox;

  @Transactional
  public Order placeOrder(CreateOrderCommand cmd) {
    Order saved = orders.save(Order.create(cmd));
    // Atomic with Order INSERT: no dual-write race!
    outbox.save(OutboxEvent.of("OrderCreated", saved.getId(), toJson(saved)));
    return saved;
  }
}`,
            trap: `Follow-up Trap: "If Outbox guarantees at-least-once delivery, what must downstream consumers implement?" Idempotency—either natural idempotent updates or a processed_events(event_id PRIMARY KEY) deduplication table inside the consumer's transaction.`
          }
        ]
      }
    ];

    /* =========================================================================
       SOURCE CONTEXT DATA: JAVA REFRESHER CHECKLIST (EXACT 8 SECTIONS)
       ========================================================================= */
    const JAVA_CHECKLIST = [
      {
        id: `java-1`,
        title: `1. Core Java & OOP`,
        items: [
          { id: `j1-1`, q: `How do JDK, JRE, and JVM differ, and what goes into Stack vs. Heap memory?`, bridge: `Spring Relevance: Singleton bean instances live on the Heap; per-request method frames and local references live on each worker/virtual thread Stack.` },
          { id: `j1-2`, q: `Why is String immutable, and when should I use StringBuilder vs. StringBuffer?`, bridge: `Spring Relevance: Safe HashMap keys for headers/properties, thread-safe bean names, and avoiding lock contention with StringBuilder.` },
          { id: `j1-3`, q: `What is the difference between an abstract class and an interface (including Java 8+ default/static methods)?`, bridge: `Spring Relevance: JDK Dynamic Proxies require interfaces (e.g., JpaRepository), while CGLIB proxies subclass concrete/abstract classes.` },
          { id: `j1-4`, q: `How do static, final, transient, and volatile keywords behave?`, bridge: `Spring Relevance: final fields enforce immutability in constructor injection; volatile ensures cross-thread visibility for flags/caches.` }
        ]
      },
      {
        id: `java-2`,
        title: `2. Exception Handling & I/O`,
        items: [
          { id: `j2-1`, q: `What is the difference between Checked and Unchecked exceptions?`, bridge: `Spring Relevance: @Transactional rolls back ONLY on unchecked RuntimeException/Error by default—checked exceptions commit unless rollbackFor is set!` },
          { id: `j2-2`, q: `How does try-with-resources work under the hood?`, bridge: `Spring Relevance: AutoCloseable cleanup for JDBC Connections, InputStreams, and RestClient responses without resource leaks.` },
          { id: `j2-3`, q: `Why do we declare serialVersionUID in a Serializable class?`, bridge: `Spring Relevance: Prevents InvalidClassException when storing sessions or cached DTOs in Redis/Hazelcast across deployments.` }
        ]
      },
      {
        id: `java-3`,
        title: `3. Collections & Generics`,
        items: [
          { id: `j3-1`, q: `When should I choose ArrayList vs. LinkedList, or HashSet vs. TreeSet?`, bridge: `Spring Relevance: Cache locality and O(1) indexed access make ArrayList almost always faster than LinkedList for DTO mapping.` },
          { id: `j3-2`, q: `How does HashMap work internally (hashing, collisions, and the equals/hashCode contract)?`, bridge: `Spring Relevance: JPA Entity equality in Set<Child> associations breaks if @Id is used in hashCode() before persist().` },
          { id: `j3-3`, q: `What is the difference between Comparable and Comparator?`, bridge: `Spring Relevance: Custom sorting of domain DTOs and Sort.Order streams.` },
          { id: `j3-4`, q: `How do Generics wildcards (? extends T vs. ? super T) work?`, bridge: `Spring Relevance: PECS (Producer Extends, Consumer Super) appears in Spring's Converter<S, T>, ResponseEntity<T>, and RestClient.` }
        ]
      },
      {
        id: `java-4`,
        title: `4. Functional Programming (Java 8+)`,
        items: [
          { id: `j4-1`, q: `What are the four core functional interfaces (Predicate, Function, Consumer, Supplier)?`, bridge: `Spring Relevance: Spring Cloud Function, ObjectProvider.getIfAvailable(Supplier), and WebClient/RestClient builders.` },
          { id: `j4-2`, q: `What is the difference between intermediate and terminal operations in Streams?`, bridge: `Spring Relevance: Lazy Stream<T> returns from Spring Data JPA repositories must stay inside @Transactional until the terminal op runs.` },
          { id: `j4-3`, q: `How does map() differ from flatMap()?`, bridge: `Spring Relevance: Transforming nested collections in DTOs and chaining async calls in WebClient/Mono.` },
          { id: `j4-4`, q: `How do I use Optional properly without calling .get() blindly?`, bridge: `Spring Relevance: JpaRepository.findById().orElseThrow(() -> new NotFoundException(...)) maps cleanly to @RestControllerAdvice.` }
        ]
      },
      {
        id: `java-5`,
        title: `5. Multithreading & Concurrency`,
        items: [
          { id: `j5-1`, q: `What is the difference between extending Thread and implementing Runnable/Callable?`, bridge: `Spring Relevance: @Async methods return void, Future, or CompletableFuture backed by TaskExecutor.` },
          { id: `j5-2`, q: `How do synchronized, volatile, and Atomic classes prevent race conditions?`, bridge: `Spring Relevance: Essential because Spring singleton beans are shared concurrently across all Tomcat worker threads.` },
          { id: `j5-3`, q: `How do ExecutorService and CompletableFuture simplify async tasks?`, bridge: `Spring Relevance: Parallelizing independent downstream REST calls with ThreadPoolTaskExecutor and context propagation.` },
          { id: `j5-4`, q: `What are Virtual Threads (Java 21+) and when are they useful?`, bridge: `Spring Relevance: spring.threads.virtual.enabled=true in Boot 3.2+ lets blocking MVC/JDBC apps scale like reactive apps.` }
        ]
      },
      {
        id: `java-6`,
        title: `6. Modern Java (Java 11 to 21+)`,
        items: [
          { id: `j6-1`, q: `Where can and can't I use the var keyword?`, bridge: `Spring Relevance: Local variables inside service/controller methods only; never for fields, method params, or return types.` },
          { id: `j6-2`, q: `How do Records reduce boilerplate code for data classes?`, bridge: `Spring Relevance: Ideal for immutable REST DTOs, @ConfigurationProperties, and Spring Data interface/record projections (never JPA @Entity!).` },
          { id: `j6-3`, q: `How do Sealed Classes and Pattern Matching in switch work together?`, bridge: `Spring Relevance: Exhaustive domain result modeling (sealed interface PaymentResult permits Approved, Declined) without default branches.` }
        ]
      },
      {
        id: `java-7`,
        title: `7. Memory Management & GC`,
        items: [
          { id: `j7-1`, q: `How are objects promoted from Young Generation to Old Generation?`, bridge: `Spring Relevance: Short-lived HTTP request DTOs should die in Eden/Survivor without promoting to Old Gen.` },
          { id: `j7-2`, q: `What are the main differences between G1GC and ZGC?`, bridge: `Spring Relevance: G1GC is the balanced default; Generational ZGC (-XX:+UseZGC -XX:+ZGenerational) gives sub-millisecond pauses for latency-SLA APIs.` },
          { id: `j7-3`, q: `What are the most common causes of memory leaks in Java?`, bridge: `Spring Relevance: Uncleaned ThreadLocals (e.g., SecurityContext/tenant MDC), OSIV sessions, and unbounded in-memory caches.` }
        ]
      }
    ];

    /* =========================================================================
       APPLICATION STATE (PERSISTED VIA window.notebookAppApi)
       ========================================================================= */
    const DEFAULT_STATE = {
      qaStatus: {},       // { [qaId]: 'mastered' | 'review' }
      qaNotes: {},        // { [qaId]: string }
      expandedIds: { 'cs-1': true }, // Open first Q&A by default for immediate depth
      javaChecked: {},    // { [itemId]: boolean }
      customTopics: [],   // [ { id, text, done } ]
      activeSchematic: {} // { [sectionId]: number }
    };

    let appState = JSON.parse(JSON.stringify(DEFAULT_STATE));
    let currentDrillId = null;

    function getAllQuestions() {
      const all = [];
      for (const sec of SECTIONS) {
        for (const q of sec.questions) {
          all.push({ sectionId: sec.id, sectionNum: sec.num, sectionTitle: sec.title, ...q });
        }
      }
      return all;
    }

    async function persistState() {
      if (window.notebookAppApi && typeof window.notebookAppApi.setAppState === 'function') {
        try {
          await window.notebookAppApi.setAppState(appState);
        } catch (e) {
          // Silently ignore persistence errors in offline preview
        }
      }
    }

    /* =========================================================================
       SYNTAX HIGHLIGHTING (PURE TOKEN CLASSES, NO INLINE HEX)
       ========================================================================= */
    function escapeHtml(str) {
      return str
        .replace(/&/g, `&amp;`)
        .replace(/</g, `&lt;`)
        .replace(/>/g, `&gt;`);
    }

    function highlightCode(raw) {
      let escaped = escapeHtml(raw);
      // Extract comments and strings safely via placeholders so tokens don't collide
      const tokens = [];
      const pushTok = (cls, text) => {
        const idx = tokens.length;
        tokens.push(`<span class="${cls}">${text}</span>`);
        return `\u0000TOK${idx}\u0000`;
      };

      // Strings
      escaped = escaped.replace(/"(?:[^"\\]|\\.)*"/g, (m) => pushTok(`tok-str`, m));
      // Line comments (// or #)
      escaped = escaped.replace(/(^|\s)(\/\/.*|#.*)$/gm, (m, pre, cmt) => pre + pushTok(`tok-cmt`, cmt));
      // Annotations
      escaped = escaped.replace(/@[A-Za-z_][A-Za-z0-9_]*/g, (m) => pushTok(`tok-type`, m));
      // Keywords
      escaped = escaped.replace(/\b(public|private|protected|class|interface|record|extends|implements|return|new|throws|throw|if|else|for|try|catch|final|static|void|boolean|int|long|var|true|false|null|SELECT|FROM|WHERE|JOIN|FETCH)\b/g,
        (m) => pushTok(`tok-kw`, m));
      // Numbers
      escaped = escaped.replace(/\b\d+\b/g, (m) => pushTok(`tok-num`, m));

      return escaped.replace(/\u0000TOK(\d+)\u0000/g, (_, idx) => tokens[Number(idx)]);
    }

    /* =========================================================================
       RENDERING
       ========================================================================= */
    function renderSidebarAndMobileNav() {
      const navList = document.getElementById(`sidebar-nav-list`);
      const mobileSelect = document.getElementById(`mobile-section-jump`);
      if (!navList || !mobileSelect) return;

      let navHtml = ``;
      let selectHtml = ``;

      for (const sec of SECTIONS) {
        const masteredCount = sec.questions.filter(q => appState.qaStatus[q.id] === `mastered`).length;
        navHtml += `
          <li>
            <button type="button" class="nav-link" data-nav-target="sec-${sec.id}" onclick="jumpToSection('sec-${sec.id}')">
              <span class="nav-idx">${sec.num}</span>
              <span>${escapeHtml(sec.title)}</span>
              <span class="nav-count">${masteredCount}/${sec.questions.length}</span>
            </button>
          </li>`;
        selectHtml += `<option value="sec-${sec.id}">${sec.num} · ${escapeHtml(sec.title)} (${masteredCount}/${sec.questions.length})</option>`;
      }

      // Section 00 Java Refresher
      const totalJava = JAVA_CHECKLIST.reduce((sum, g) => sum + g.items.length, 0);
      const doneJava = JAVA_CHECKLIST.reduce((sum, g) => sum + g.items.filter(i => appState.javaChecked[i.id]).length, 0);
      navHtml += `
        <li style="margin-top: var(--space-xs); border-top: var(--rule); padding-top: var(--space-xs);">
          <button type="button" class="nav-link" data-nav-target="sec-java-checklist" onclick="jumpToSection('sec-java-checklist')">
            <span class="nav-idx">00</span>
            <span>Java Refresher</span>
            <span class="nav-count">${doneJava}/${totalJava}</span>
          </button>
        </li>`;
      selectHtml += `<option value="sec-java-checklist">00 · Java Refresher Checklist (${doneJava}/${totalJava})</option>`;

      navList.innerHTML = navHtml;
      mobileSelect.innerHTML = selectHtml;
    }

    function renderSchematic(sec) {
      if (!sec.interactiveSchematic) return ``;
      const selectedIdx = appState.activeSchematic[sec.id] ?? 0;
      const nodes = sec.interactiveSchematic.nodes;
      const activeNode = nodes[selectedIdx] || nodes[0];

      const nodesHtml = nodes.map((n, idx) => `
        <button type="button"
                class="arch-node ${idx === selectedIdx ? `is-selected` : ``}"
                aria-pressed="${idx === selectedIdx ? `true` : `false`}"
                onclick="selectSchematicNode('${sec.id}', ${idx})">
          <span class="arch-node-step">STEP ${n.step}</span>
          <span class="arch-node-title">${escapeHtml(n.label)}</span>
        </button>`).join(``);

      return `
        <div class="arch-panel">
          <div style="display:flex; justify-content:space-between; align-items:center; flex-wrap:wrap; gap:var(--space-sm);">
            <span class="label-mono">${escapeHtml(sec.interactiveSchematic.title)}</span>
          </div>
          <div class="arch-flow">${nodesHtml}</div>
          <div class="arch-detail-box" id="schematic-detail-${sec.id}">
            <h4>Step ${activeNode.step}: ${escapeHtml(activeNode.label)}</h4>
            <p>${escapeHtml(activeNode.detail)}</p>
          </div>
        </div>`;
    }

    function renderReferenceTable(sec) {
      if (!sec.referenceTable) return ``;
      const t = sec.referenceTable;
      const headHtml = t.headers.map(h => `<th>${escapeHtml(h)}</th>`).join(``);
      const bodyHtml = t.rows.map(row =>
        `<tr>${row.map((cell, i) => `<td>${i === 0 ? `<span class="mono-inline">${escapeHtml(cell)}</span>` : escapeHtml(cell)}</td>`).join(``)}</tr>`
      ).join(``);

      return `
        <div class="table-wrap">
          <div class="label-mono" style="margin-bottom: var(--space-xs);">${escapeHtml(t.caption)}</div>
          <table class="ref-table">
            <thead><tr>${headHtml}</tr></thead>
            <tbody>${bodyHtml}</tbody>
          </table>
        </div>`;
    }

    function renderQACard(q) {
      const status = appState.qaStatus[q.id] || `unreviewed`;
      const isExpanded = Boolean(appState.expandedIds[q.id]);
      const note = appState.qaNotes[q.id] || ``;
      const diffClass = q.difficulty === `ARCHITECT` ? `tag-blue` : `tag-gray`;

      return `
        <article class="qa-card ${isExpanded ? `is-expanded` : ``}" id="qa-${q.id}" data-status="${status}">
          <div class="qa-top">
            <div class="qa-question-wrap">
              <div class="qa-meta-row">
                <span class="tag ${diffClass}">${q.difficulty}</span>
                ${status === `mastered` ? `<span class="tag tag-positive">Mastered</span>` : ``}
                ${status === `review` ? `<span class="tag tag-warning">Needs Review</span>` : ``}
                ${note.trim() ? `<span class="tag tag-gray">Has Note</span>` : ``}
              </div>
              <h3 class="qa-title">${escapeHtml(q.q)}</h3>
            </div>
            <div class="qa-controls">
              <button type="button"
                      class="status-btn ${status === `mastered` ? `active-mastered` : ``}"
                      aria-pressed="${status === `mastered` ? `true` : `false`}"
                      onclick="setQaStatus('${q.id}', 'mastered')">
                <span aria-hidden="true">✓</span> Mastered
              </button>
              <button type="button"
                      class="status-btn ${status === `review` ? `active-review` : ``}"
                      aria-pressed="${status === `review` ? `true` : `false`}"
                      onclick="setQaStatus('${q.id}', 'review')">
                <span aria-hidden="true">!</span> Review
              </button>
              <button type="button"
                      class="btn btn-secondary btn-sm"
                      aria-expanded="${isExpanded ? `true` : `false`}"
                      onclick="toggleQaExpand('${q.id}')">
                ${isExpanded ? `Hide Deep Dive` : `Code & Deep Dive`}
              </button>
            </div>
          </div>

          <div class="qa-direct-answer">
            <span class="label-mono">30-Second Interview Answer</span>
            <p>${escapeHtml(q.directAnswer)}</p>
          </div>

          <div class="qa-details">
            <div class="qa-deep-grid">
              <div style="display:flex; flex-direction:column; gap:var(--space-md);">
                <div class="qa-prose">
                  <span class="label-mono">Architectural Deep Dive</span>
                  <p>${escapeHtml(q.deepDive)}</p>
                </div>
                <div class="qa-trap">
                  <span class="label-mono">Interviewer Follow-Up</span>
                  <p>${escapeHtml(q.trap)}</p>
                </div>
              </div>

              <div class="code-panel">
                <div class="code-header">
                  <span class="code-lang">${escapeHtml(q.codeLang)}</span>
                  <button type="button" class="copy-btn" onclick="copyCodeSnippet('${q.id}', this)">Copy Code</button>
                </div>
                <pre class="code-pre"><code>${highlightCode(q.code)}</code></pre>
              </div>
            </div>

            <div class="note-box">
              <label for="note-${q.id}" class="field-label">Personal Study Note (auto-saved)</label>
              <textarea id="note-${q.id}" class="note-textarea" placeholder="Add your own reminders, project examples, or edge cases..." oninput="saveQaNote('${q.id}', this.value)">${escapeHtml(note)}</textarea>
            </div>
          </div>
        </article>`;
    }

    function renderSections() {
      const container = document.getElementById(`sections-container`);
      const emptyBox = document.getElementById(`empty-filter-state`);
      const searchEl = document.getElementById(`search-input`);
      const diffEl = document.getElementById(`difficulty-select`);
      const statusEl = document.getElementById(`status-select`);
      if (!container || !emptyBox || !searchEl || !diffEl || !statusEl) return;

      const query = searchEl.value.trim().toLowerCase();
      const diffFilter = diffEl.value;
      const statusFilter = statusEl.value;

      let totalVisibleQas = 0;
      let html = ``;

      for (const sec of SECTIONS) {
        const filteredQuestions = sec.questions.filter(q => {
          const st = appState.qaStatus[q.id] || `unreviewed`;
          if (diffFilter !== `all` && q.difficulty !== diffFilter) return false;
          if (statusFilter !== `all` && st !== statusFilter) return false;
          if (query) {
            const haystack = `${sec.title} ${q.q} ${q.directAnswer} ${q.deepDive} ${q.code} ${q.trap}`.toLowerCase();
            if (!haystack.includes(query)) return false;
          }
          return true;
        });

        if (filteredQuestions.length === 0) continue;
        totalVisibleQas += filteredQuestions.length;

        const isDefaultUnfiltered = !query && diffFilter === `all` && statusFilter === `all`;
        html += `
          <section id="sec-${sec.id}" class="study-section" aria-labelledby="heading-${sec.id}">
            <div class="section-head">
              <div>
                <div class="section-kicker">
                  <span class="label-mono">Domain ${sec.num}</span>
                  <span class="tag tag-gray">${filteredQuestions.length} Q&amp;As</span>
                </div>
                <h2 id="heading-${sec.id}" class="headline-split">${escapeHtml(sec.title)}</h2>
              </div>
            </div>
            <p class="section-summary">${escapeHtml(sec.summary)}</p>
            ${isDefaultUnfiltered ? renderSchematic(sec) : ``}
            ${isDefaultUnfiltered ? renderReferenceTable(sec) : ``}
            <div class="qa-list">
              ${filteredQuestions.map(renderQACard).join(``)}
            </div>
          </section>`;
      }

      container.innerHTML = html;
      if (totalVisibleQas === 0) {
        emptyBox.classList.add(`is-visible`);
      } else {
        emptyBox.classList.remove(`is-visible`);
      }

      updateKpis(totalVisibleQas, query, diffFilter, statusFilter);
    }

    function renderJavaChecklist() {
      const grid = document.getElementById(`java-checklist-grid`);
      if (!grid) return;

      grid.innerHTML = JAVA_CHECKLIST.map(group => {
        const done = group.items.filter(i => appState.javaChecked[i.id]).length;
        const itemsHtml = group.items.map(item => {
          const checked = Boolean(appState.javaChecked[item.id]);
          return `
            <label class="check-item ${checked ? `is-checked` : ``}">
              <input type="checkbox" ${checked ? `checked` : ``} onchange="toggleJavaItem('${item.id}', this.checked)">
              <div>
                <span class="check-q">${escapeHtml(item.q)}</span>
                <span class="check-bridge">${escapeHtml(item.bridge)}</span>
              </div>
            </label>`;
        }).join(``);

        return `
          <div class="checklist-card">
            <div class="checklist-card-head">
              <h3>${escapeHtml(group.title)}</h3>
              <span class="label-mono">${done}/${group.items.length}</span>
            </div>
            <div>${itemsHtml}</div>
          </div>`;
      }).join(``);

      renderCustomTopics();
    }

    function renderCustomTopics() {
      const list = document.getElementById(`custom-topics-list`);
      const countEl = document.getElementById(`custom-topic-count`);
      if (!list || !countEl) return;

      countEl.textContent = `${appState.customTopics.length} saved`;
      if (appState.customTopics.length === 0) {
        list.innerHTML = `<p style="margin:0; font-size:0.8125rem; color:var(--on-surface-variant);">No custom topics added yet. Add a question or topic above to track it alongside the checklist.</p>`;
        return;
      }

      list.innerHTML = appState.customTopics.map(t => `
        <div style="display:flex; justify-content:space-between; align-items:center; gap:var(--space-sm); background:var(--background); padding:var(--space-xs) var(--space-sm); border-bottom:var(--rule);">
          <label class="check-item ${t.done ? `is-checked` : ``}" style="border:0; flex:1;">
            <input type="checkbox" ${t.done ? `checked` : ``} onchange="toggleCustomTopic('${t.id}', this.checked)">
            <span class="check-q">${escapeHtml(t.text)}</span>
          </label>
          <button type="button" class="btn-danger-ghost btn-sm" onclick="removeCustomTopic('${t.id}')">Remove</button>
        </div>`).join(``);
    }

    function updateKpis(visibleCount, query, diffFilter, statusFilter) {
      const all = getAllQuestions();
      const total = all.length;
      const mastered = all.filter(q => appState.qaStatus[q.id] === `mastered`).length;
      const review = all.filter(q => appState.qaStatus[q.id] === `review`).length;
      const pct = total ? Math.round((mastered / total) * 100) : 0;

      const totalJava = JAVA_CHECKLIST.reduce((sum, g) => sum + g.items.length, 0);
      const doneJava = JAVA_CHECKLIST.reduce((sum, g) => sum + g.items.filter(i => appState.javaChecked[i.id]).length, 0);

      const elMastered = document.getElementById(`kpi-mastered`);
      const elPct = document.getElementById(`kpi-mastered-pct`);
      const elReview = document.getElementById(`kpi-review`);
      const elJava = document.getElementById(`kpi-java-done`);
      const elVis = document.getElementById(`kpi-visible-count`);
      const elFilterLbl = document.getElementById(`kpi-active-filter-label`);
      const sideText = document.getElementById(`sidebar-progress-text`);
      const sideFill = document.getElementById(`sidebar-progress-fill`);

      if (elMastered) elMastered.textContent = `${mastered} / ${total}`;
      if (elPct) elPct.textContent = `${pct}% readiness`;
      if (elReview) elReview.textContent = String(review);
      if (elJava) elJava.textContent = `${doneJava} / ${totalJava}`;
      if (elVis && visibleCount !== undefined) elVis.textContent = String(visibleCount);

      if (elFilterLbl) {
        const parts = [];
        if (diffFilter && diffFilter !== `all`) parts.push(diffFilter);
        if (statusFilter && statusFilter !== `all`) parts.push(statusFilter);
        if (query) parts.push(`"${query}"`);
        elFilterLbl.textContent = parts.length ? `Filtered: ${parts.join(` · `)}` : `All 9 Spring Boot domains`;
      }

      if (sideText) sideText.textContent = `${mastered} of ${total} Q&As mastered`;
      if (sideFill) sideFill.style.width = `${pct}%`;

      renderSidebarAndMobileNav();
    }

    /* =========================================================================
       INTERACTIVE HANDLERS (ALL HOISTED FUNCTION DECLARATIONS)
       ========================================================================= */
    function jumpToSection(targetId) {
      const el = document.getElementById(targetId);
      if (el) {
        el.scrollIntoView({ behavior: `smooth`, block: `start` });
        setActiveNav(targetId);
      }
    }

    function setActiveNav(targetId) {
      const links = document.querySelectorAll(`.nav-link`);
      links.forEach(btn => {
        if (btn.dataset.navTarget === targetId) {
          btn.classList.add(`is-active`);
        } else {
          btn.classList.remove(`is-active`);
        }
      });
    }

    function selectSchematicNode(secId, idx) {
      appState.activeSchematic[secId] = idx;
      renderSections();
      persistState();
    }

    function setQaStatus(qaId, status) {
      if (appState.qaStatus[qaId] === status) {
        delete appState.qaStatus[qaId];
      } else {
        appState.qaStatus[qaId] = status;
      }
      renderSections();
      if (currentDrillId === qaId) renderDrillCard();
      persistState();
    }

    function toggleQaExpand(qaId) {
      appState.expandedIds[qaId] = !appState.expandedIds[qaId];
      renderSections();
      persistState();
    }

    function expandAllVisible(expand) {
      for (const q of getAllQuestions()) {
        appState.expandedIds[q.id] = expand;
      }
      renderSections();
      persistState();
    }

    function saveQaNote(qaId, val) {
      appState.qaNotes[qaId] = val;
      persistState();
    }

    function copyCodeSnippet(qaId, btn) {
      const q = getAllQuestions().find(item => item.id === qaId);
      if (!q || !btn) return;
      if (navigator.clipboard && typeof navigator.clipboard.writeText === `function`) {
        navigator.clipboard.writeText(q.code).then(() => {
          btn.textContent = `Copied`;
          setTimeout(() => { btn.textContent = `Copy Code`; }, 1500);
        }).catch(() => {
          btn.textContent = `Select & Copy`;
        });
      } else {
        btn.textContent = `Clipboard N/A`;
      }
    }

    function applyFilters() {
      renderSections();
    }

    function filterByStatus(status) {
      const sel = document.getElementById(`status-select`);
      if (sel) sel.value = status;
      renderSections();
    }

    function clearFilters() {
      const s = document.getElementById(`search-input`);
      const d = document.getElementById(`difficulty-select`);
      const st = document.getElementById(`status-select`);
      if (s) s.value = ``;
      if (d) d.value = `all`;
      if (st) st.value = `all`;
      renderSections();
    }

    function toggleJavaItem(itemId, checked) {
      appState.javaChecked[itemId] = checked;
      renderJavaChecklist();
      updateKpis();
      persistState();
    }

    function addCustomTopic(event) {
      event.preventDefault();
      const input = document.getElementById(`custom-topic-input`);
      const msg = document.getElementById(`custom-topic-msg`);
      if (!input || !msg) return;

      const text = input.value.trim();
      if (text.length < 4) {
        msg.textContent = `Please enter at least 4 characters for your study topic.`;
        msg.style.display = `block`;
        return;
      }
      msg.style.display = `none`;
      appState.customTopics.unshift({
        id: `ct-${Date.now()}`,
        text,
        done: false
      });
      input.value = ``;
      renderCustomTopics();
      persistState();
    }

    function toggleCustomTopic(id, checked) {
      const topic = appState.customTopics.find(t => t.id === id);
      if (topic) topic.done = checked;
      renderCustomTopics();
      persistState();
    }

    function removeCustomTopic(id) {
      appState.customTopics = appState.customTopics.filter(t => t.id !== id);
      renderCustomTopics();
      persistState();
    }

    /* =========================================================================
       MOCK INTERVIEW DRILL MODE
       ========================================================================= */
    function toggleDrillPanel() {
      const panel = document.getElementById(`drill-panel`);
      if (!panel) return;
      const opening = !panel.classList.contains(`is-open`);
      panel.classList.toggle(`is-open`, opening);
      if (opening) {
        nextDrillQuestion(`all`);
        panel.scrollIntoView({ behavior: `smooth`, block: `start` });
      }
    }

    function nextDrillQuestion(mode) {
      const all = getAllQuestions();
      let pool = all;
      if (mode === `review`) {
        const flagged = all.filter(q => appState.qaStatus[q.id] === `review`);
        if (flagged.length > 0) pool = flagged;
      } else {
        const unmastered = all.filter(q => appState.qaStatus[q.id] !== `mastered`);
        if (unmastered.length > 0) pool = unmastered;
      }
      const candidates = pool.length > 1 ? pool.filter(q => q.id !== currentDrillId) : pool;
      const pick = candidates[Math.floor(Math.random() * candidates.length)];
      if (!pick) return;
      currentDrillId = pick.id;
      renderDrillCard(false);
    }

    function renderDrillCard(revealed) {
      const box = document.getElementById(`drill-card-body`);
      const q = getAllQuestions().find(item => item.id === currentDrillId);
      if (!box || !q) return;
      const status = appState.qaStatus[q.id] || `unreviewed`;

      box.innerHTML = `
        <div class="qa-meta-row">
          <span class="label-mono">${q.sectionNum} · ${escapeHtml(q.sectionTitle)}</span>
          <span class="tag ${q.difficulty === `ARCHITECT` ? `tag-blue` : `tag-gray`}">${q.difficulty}</span>
          ${status === `mastered` ? `<span class="tag tag-positive">Mastered</span>` : ``}
          ${status === `review` ? `<span class="tag tag-warning">Needs Review</span>` : ``}
        </div>
        <h3 style="margin:0; font-size: var(--headline-size); font-weight:600;">${escapeHtml(q.q)}</h3>
        ${revealed ? `
          <div class="qa-direct-answer" style="background:var(--surface-container);">
            <span class="label-mono">30-Second Answer</span>
            <p>${escapeHtml(q.directAnswer)}</p>
          </div>
          <div class="qa-prose" style="background:var(--surface-container);">
            <span class="label-mono">Deep Dive &amp; Follow-Up Trap</span>
            <p>${escapeHtml(q.deepDive)}</p>
            <p style="margin-top:var(--space-xs);"><strong>Trap:</strong> ${escapeHtml(q.trap)}</p>
          </div>
          <div style="display:flex; gap:var(--space-sm); flex-wrap:wrap;">
            <button type="button" class="status-btn ${status === `mastered` ? `active-mastered` : ``}" onclick="setQaStatus('${q.id}', 'mastered'); renderDrillCard(true);">✓ Mark Mastered</button>
            <button type="button" class="status-btn ${status === `review` ? `active-review` : ``}" onclick="setQaStatus('${q.id}', 'review'); renderDrillCard(true);">! Flag for Review</button>
          </div>
        ` : `
          <p style="margin:0; color:var(--on-surface-variant);">Formulate your 30-second verbal explanation and architectural trade-offs before revealing the reference answer.</p>
          <div>
            <button type="button" class="btn btn-primary btn-sm" onclick="renderDrillCard(true)">Reveal Reference Answer</button>
          </div>
        `}`;
    }

    /* =========================================================================
       EXPORT & INLINE TWO-STEP RESET
       ========================================================================= */
    function exportStudyNotes() {
      const all = getAllQuestions();
      const lines = [
        `SPRING BOOT 3.x TECHNICAL INTERVIEW STUDY SHEET`,
        `===============================================`,
        ``
      ];

      for (const q of all) {
        const st = appState.qaStatus[q.id] || `unreviewed`;
        const note = (appState.qaNotes[q.id] || ``).trim();
        lines.push(`[${q.sectionNum} ${q.sectionTitle}] (${q.difficulty}) [${st.toUpperCase()}]`);
        lines.push(`Q: ${q.q}`);
        lines.push(`A: ${q.directAnswer}`);
        if (note) lines.push(`Note: ${note}`);
        lines.push(``);
      }

      if (appState.customTopics.length > 0) {
        lines.push(`CUSTOM TOPICS`);
        lines.push(`-------------`);
        for (const t of appState.customTopics) {
          lines.push(`[${t.done ? `x` : ` `}] ${t.text}`);
        }
      }

      const content = lines.join(`\n`);
      if (window.notebookAppApi && typeof window.notebookAppApi.triggerFileDownload === `function`) {
        window.notebookAppApi.triggerFileDownload({
          content,
          contentType: `text/plain`,
          encoding: `UTF-8`,
          filename: `spring-boot-interview-study-sheet.txt`
        });
      }
    }

    function handleResetProgress(btn) {
      if (!btn) return;
      if (btn.dataset.armed !== `true`) {
        btn.dataset.armed = `true`;
        btn.textContent = `Click again to confirm reset`;
        setTimeout(() => {
          if (btn.dataset.armed === `true`) {
            btn.dataset.armed = `false`;
            btn.textContent = `Reset Progress`;
          }
        }, 4000);
        return;
      }
      btn.dataset.armed = `false`;
      btn.textContent = `Reset Progress`;
      appState = JSON.parse(JSON.stringify(DEFAULT_STATE));
      renderSections();
      renderJavaChecklist();
      persistState();
    }

    /* =========================================================================
       INITIALIZATION & SCROLLSPY
       ========================================================================= */
    function setupScrollSpy() {
      if (typeof IntersectionObserver === `undefined`) return;
      const targets = document.querySelectorAll(`.study-section`);
      const observer = new IntersectionObserver((entries) => {
        for (const entry of entries) {
          if (entry.isIntersecting) {
            setActiveNav(entry.target.id);
            break;
          }
        }
      }, { rootMargin: `-15% 0px -70% 0px`, threshold: 0.01 });

      targets.forEach(t => observer.observe(t));
    }

    async function initApp() {
      if (window.notebookAppApi && typeof window.notebookAppApi.getAppState === `function`) {
        try {
          const saved = await window.notebookAppApi.getAppState();
          if (saved && typeof saved === `object`) {
            appState = {
              qaStatus: saved.qaStatus || {},
              qaNotes: saved.qaNotes || {},
              expandedIds: saved.expandedIds || {},
              javaChecked: saved.javaChecked || {},
              customTopics: Array.isArray(saved.customTopics) ? saved.customTopics : [],
              activeSchematic: saved.activeSchematic || {}
            };
          }
        } catch (e) {
          // Proceed with default empty state
        }
      }

      renderSections();
      renderJavaChecklist();
      setupScrollSpy();
      setActiveNav(`sec-core-spring`);

      if (window.notebookAppApi && typeof window.notebookAppApi.notifyAppReady === `function`) {
        window.notebookAppApi.notifyAppReady();
      }
    }

    document.addEventListener(`DOMContentLoaded`, initApp);
