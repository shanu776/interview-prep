/* =========================================================================
       DATA MODEL: 9 Complete Sections grounded in the Java Refresher Checklist
       & extended to Enterprise Architecture, System Design, and Design Patterns.
       All strings use backtick template literals safely.
       ========================================================================= */

    const SECTIONS = [
      {
        id: `core-java`,
        num: `01`,
        title: `Core Java & OOP`,
        headlineHtml: `Core Java &amp; <strong>OOP Foundations</strong>`,
        versionTag: `Java 8–21`,
        lede: `Understand how bytecode executes on the JVM, how Stack and Heap partition runtime data, why String immutability anchors security and pooling, and how modern interfaces reshape OOP design.`,
        tags: [`JVM Architecture`, `Memory Layout`, `Immutability`, `OOP Contracts`, `Keywords`],
        schematic: {
          title: `JVM Execution & Runtime Memory Layout`,
          subtitle: `Thread-private Stack frames vs. shared Heap & Metaspace`,
          type: `jvm-memory`
        },
        topics: [
          {
            id: `core-1`,
            badge: `Architecture`,
            layout: `split`,
            question: `How do JDK, JRE, and JVM differ, and what goes into Stack vs. Heap memory?`,
            summary: `JDK bundles developer tooling (javac, jdb, jlink) on top of the runtime; JRE provides the core class libraries plus the JVM; the JVM executes platform-independent bytecode via class loading, interpretation, JIT compilation, and garbage collection.`,
            bullets: [
              `<strong>JDK (Java Development Kit):</strong> Superset containing <span class="inline-code">javac</span>, <span class="inline-code">jar</span>, <span class="inline-code">jconsole</span>, and runtime libraries. Since Java 11, Oracle/OpenJDK stopped shipping standalone JRE installers—use <span class="inline-code">jlink</span> to build minimal custom runtimes.`,
              `<strong>JVM (Java Virtual Machine):</strong> Abstract machine executing <span class="inline-code">.class</span> bytecode. Subsystems include ClassLoader (Bootstrap, Platform, Application), Runtime Data Areas, Execution Engine (Interpreter + C1/C2 JIT), and GC.`,
              `<strong>Stack Memory (Per Thread):</strong> Stores method call frames, primitive local variables, and object <em>references</em>. LIFO allocation, ultra-fast pointer movement, fails with <span class="inline-code">StackOverflowError</span>.`,
              `<strong>Heap Memory (Shared):</strong> Stores all object instances, arrays, and the String Constant Pool. Managed by Garbage Collection; fails with <span class="inline-code">OutOfMemoryError: Java heap space</span>.`
            ],
            callout: {
              tone: `info`,
              title: `Under the Hood — Escape Analysis & Scalar Replacement`,
              text: `The JIT compiler (C2) performs Escape Analysis. If an object never escapes a method or thread, the JVM may allocate its fields directly on the Stack or CPU registers (scalar replacement) instead of the Heap.`
            },
            codeTitle: `MemoryAllocationTrace.java`,
            code: `public class MemoryAllocationTrace {
  public static void main(String[] args) {
    int count = 42;                     // Primitive stored in main's Stack frame
    User u = new User("Amina");         // Ref 'u' on Stack; User object + "Amina" on Heap
    greet(u, count);
  }

  static void greet(User target, int n) { // New Stack frame created
    String msg = "Hi " + target.name();   // Dynamic String allocated on Heap
    System.out.println(msg + " #" + n);
  } // Frame popped immediately on return; 'msg' becomes eligible for Young GC
}`
          },
          {
            id: `core-2`,
            badge: `Comparison`,
            layout: `table`,
            question: `Why is String immutable, and when should I use StringBuilder vs. StringBuffer?`,
            summary: `String immutability allows safe String Pool interning, thread safety without locks, security for class names and network endpoints, and O(1) cached hash codes in hash-based collections.`,
            tableHeaders: [`Type`, `Mutability`, `Thread Safety`, `Storage / Backing`, `Best Use Case`],
            tableRows: [
              [`String`, `Immutable (private final byte[] since Java 9 Compact Strings)`, `Inherently thread-safe`, `String Pool (for literals) or Heap`, `Map keys, constants, config, shared read-heavy values`],
              [`StringBuilder`, `Mutable char/byte buffer`, `Not synchronized (fastest)`, `Heap (resizable array, capacity 16 default)`, `Loop concatenation, dynamic SQL/JSON building in one thread`],
              [`StringBuffer`, `Mutable char/byte buffer`, `Synchronized methods`, `Heap (legacy monitor lock on append)`, `Legacy APIs requiring shared mutable string across threads`]
            ],
            callout: {
              tone: `warn`,
              title: `Interview Trap — Loop Concatenation & Java 9+ StringConcatFactory`,
              text: `Single-expression concatenation like "a" + b + c compiles via invokedynamic (StringConcatFactory) in Java 9+, which is fast. However, += inside a loop still creates a new StringBuilder and intermediate String every iteration—always hoist StringBuilder outside loops.`
            },
            codeTitle: `StringPoolAndBuilder.java`,
            code: `String s1 = "java";                  // Interned in String Pool
String s2 = "java";                  // Reuses same pool reference (s1 == s2 is true)
String s3 = new String("java");      // Forces distinct Heap object (s1 == s3 is false)
String s4 = s3.intern();             // Returns pooled reference (s1 == s4 is true)

// Avoid O(n^2) copying in loops; pre-size StringBuilder when length is known
StringBuilder sb = new StringBuilder(128);
for (int i = 0; i < 10; i++) {
  sb.append("item-").append(i).append(';');
}`
          },
          {
            id: `core-3`,
            badge: `OOP Design`,
            layout: `table`,
            question: `What is the difference between an abstract class and an interface (including Java 8+ default/static methods)?`,
            summary: `Abstract classes model shared identity and mutable state ("is-a") with single inheritance; interfaces define behavioral contracts ("can-do") supporting multiple inheritance of type plus default, static, and Java 9 private helper methods.`,
            tableHeaders: [`Dimension`, `Abstract Class`, `Interface (Java 8 / 9+)`],
            tableRows: [
              [`State & Fields`, `Can hold mutable instance fields and any visibility`, `Only public static final constants (no instance state)`],
              [`Constructors`, `Yes — invoked via super() by subclasses`, `No constructors`],
              [`Inheritance`, `Single class inheritance (extends OneClass)`, `Multiple interface implementation (implements A, B)`],
              [`Methods`, `Concrete, abstract, static, final, protected/package-private`, `Abstract, default (Java 8), static (Java 8), private helpers (Java 9)`],
              [`Diamond Conflict`, `N/A (single parent class)`, `Must override conflicting default method and pick Interface.super.m()`]
            ],
            codeTitle: `ModernInterfaceEvolution.java`,
            code: `public interface Auditable {
  String actor();

  default String auditStamp() {               // Java 8 default method
    return formatEntry(actor(), "EVENT");
  }

  static boolean isValidActor(String id) {    // Java 8 static utility
    return id != null && !id.isBlank();
  }

  private String formatEntry(String a, String tag) { // Java 9 private helper
    return "[" + tag + "] " + a;
  }
}`
          },
          {
            id: `core-4`,
            badge: `Keywords`,
            layout: `tiles`,
            question: `How do static, final, transient, and volatile keywords behave?`,
            summary: `These four modifiers govern class-level ownership, mutability locks, serialization boundaries, and Java Memory Model visibility.`,
            tiles: [
              {
                title: `static`,
                tag: `Class Scope`,
                body: `Belongs to the class metadata (Metaspace), not any instance. Shared across all objects; static methods cannot access instance 'this' and are resolved at compile time (method hiding, not overriding).`
              },
              {
                title: `final`,
                tag: `Immutability Lock`,
                body: `On a variable: reference cannot be reassigned (objects it points to CAN still mutate). On a method: cannot be overridden. On a class: cannot be subclassed (e.g., String, LocalDate).`
              },
              {
                title: `transient`,
                tag: `Serialization Skip`,
                body: `Excludes a field from Java's default ObjectOutputStream serialization (e.g., passwords, derived caches, non-serializable sockets). Restores to type default (null/0/false) upon deserialization.`
              },
              {
                title: `volatile`,
                tag: `JMM Visibility`,
                body: `Forces reads/writes directly against main memory and inserts memory barriers to prevent instruction reordering. Guarantees visibility across threads, NOT atomicity for compound ops like count++.`
              }
            ],
            callout: {
              tone: `success`,
              title: `Production Rule — Final Fields & Safe Publication`,
              text: `In the Java Memory Model, properly initialized final fields have special thread-safety guarantees: once a constructor finishes without leaking 'this', any thread seeing the object sees the initialized final fields without extra synchronization.`
            }
          }
        ],
        drill: {
          prompt: `Consider: private final List<String> tags = new ArrayList<>(); and private volatile int counter = 0;. Which statement is strictly TRUE?`,
          options: [
            `tags cannot have elements added to it after construction, and counter++ is thread-safe.`,
            `tags can still have elements added/removed, and counter++ has a race condition across multiple threads.`,
            `Neither tags nor counter can be modified inside a static method.`,
            `volatile forces counter to be stored on the Thread Stack rather than the Heap.`
          ],
          correctIndex: 1,
          rationale: `final prevents reassigning the reference 'tags', not mutating the ArrayList's internal elements. Meanwhile, volatile ensures visibility of writes to 'counter', but counter++ is a 3-step read-modify-write operation that still loses updates under contention—use AtomicInteger or LongAdder.`
        }
      },

      {
        id: `exceptions-io`,
        num: `02`,
        title: `Exception Handling & I/O`,
        headlineHtml: `Exception Handling &amp; <strong>I/O Mechanics</strong>`,
        versionTag: `Java 7–21`,
        lede: `Distinguish recoverable domain failures from programmer errors, trace how the compiler desugars try-with-resources with suppressed exceptions, and avoid serialization traps.`,
        tags: [`Throwable Hierarchy`, `AutoCloseable`, `Suppressed Exceptions`, `Serialization`, `NIO.2`],
        schematic: {
          title: `Java Throwable Hierarchy & Handling Policy`,
          subtitle: `Compile-time checked contracts vs. unchecked runtime defects and fatal JVM errors`,
          type: `throwable-tree`
        },
        topics: [
          {
            id: `exc-1`,
            badge: `Hierarchy`,
            layout: `table`,
            question: `What is the difference between Checked and Unchecked exceptions?`,
            summary: `Checked exceptions represent anticipated external failures the caller should handle or declare; unchecked exceptions signal programming bugs or violated preconditions; Errors indicate fatal JVM conditions.`,
            tableHeaders: [`Category`, `Base Class`, `Compiler Check`, `Typical Examples`, `Handling Guidance`],
            tableRows: [
              [`Checked Exception`, `Exception (excluding RuntimeException)`, `Yes — must catch or declare throws`, `IOException, SQLException, TimeoutException`, `Recover, retry with backoff, or wrap in a domain exception`],
              [`Unchecked Exception`, `RuntimeException`, `No — optional to catch`, `NullPointerException, IllegalArgumentException, IllegalStateException`, `Validate inputs early; fix code rather than catching broadly`],
              [`JVM Error`, `Error`, `No — never catch in app logic`, `OutOfMemoryError, StackOverflowError, NoClassDefFoundError`, `Let fail fast, log/alert, inspect heap dumps or stack depth`]
            ],
            callout: {
              tone: `warn`,
              title: `Overriding Rule & Anti-Patterns`,
              text: `An overriding subclass method may throw fewer or narrower checked exceptions than the superclass method—never broader ones. Never catch Exception/Throwable silently in an empty block, and avoid using exceptions for normal control flow.`
            }
          },
          {
            id: `exc-2`,
            badge: `Bytecode`,
            layout: `split`,
            question: `How does try-with-resources work under the hood?`,
            summary: `Any object implementing AutoCloseable (or Closeable) declared in the try(...) header is automatically closed in reverse declaration order inside compiler-generated finally blocks, preserving primary exceptions via addSuppressed().`,
            bullets: [
              `<strong>Compiler Desugaring:</strong> The compiler rewrites <span class="inline-code">try (R r = ...)</span> into nested try-catch-finally blocks that track the primary Throwable and invoke <span class="inline-code">r.close()</span> automatically.`,
              `<strong>Suppressed Exceptions:</strong> Before Java 7, an exception thrown inside <span class="inline-code">finally</span> overwrote the original exception from the <span class="inline-code">try</span> block. Now, any exception from <span class="inline-code">close()</span> is attached via <span class="inline-code">primaryEx.addSuppressed(closeEx)</span> and accessible with <span class="inline-code">getSuppressed()</span>.`,
              `<strong>Reverse Closing Order:</strong> Resources are closed in the exact reverse order they were opened (LIFO), so outer wrappers flush before inner streams close.`,
              `<strong>Java 9 Enhancement:</strong> Effectively final resource variables declared before the <span class="inline-code">try</span> block can be referenced directly inside <span class="inline-code">try (reader)</span>.`
            ],
            codeTitle: `TryWithResourcesSuppressed.java`,
            code: `try (var conn = dataSource.getConnection();
     var stmt = conn.prepareStatement("SELECT id FROM orders WHERE status = ?")) {
  stmt.setString(1, "PENDING");
  try (var rs = stmt.executeQuery()) {
    while (rs.next()) { process(rs.getLong(1)); }
  }
} catch (SQLException primary) {
  for (Throwable suppressed : primary.getSuppressed()) {
    log.warn("Close failure suppressed: {}", suppressed.getMessage());
  }
  throw primary;
}`
          },
          {
            id: `exc-3`,
            badge: `Serialization`,
            layout: `split`,
            question: `Why do we declare serialVersionUID in a Serializable class?`,
            summary: `serialVersionUID acts as an explicit schema version stamp; without it, the JVM hashes fields and methods at runtime, causing InvalidClassException whenever a class evolves.`,
            bullets: [
              `<strong>Default Calculation Fragility:</strong> If omitted, the compiler computes a 64-bit SHA hash from class name, interfaces, fields, and method signatures. Adding even a helper method or private field changes that hash.`,
              `<strong>Explicit Compatibility:</strong> Declaring <span class="inline-code">private static final long serialVersionUID = 1L;</span> guarantees compatible deserialization across minor non-breaking additions (new fields default to <span class="inline-code">null</span> / <span class="inline-code">0</span>).`,
              `<strong>Security &amp; Modern Practice:</strong> Native Java <span class="inline-code">ObjectInputStream</span> executes readObject hooks during deserialization, creating RCE gadget risks on untrusted bytes. Prefer JSON/Protobuf, or apply JEP 290 <span class="inline-code">ObjectInputFilter</span>. Note that Java <span class="inline-code">record</span>s deserialize exclusively through their canonical constructor!`
            ],
            codeTitle: `SafeSerializableDto.java`,
            code: `public final class SessionToken implements Serializable {
  private static final long serialVersionUID = 202601L;

  private final String userId;
  private transient String rawSecret; // Excluded from serialized byte stream

  public SessionToken(String userId, String rawSecret) {
    this.userId = userId;
    this.rawSecret = rawSecret;
  }
}`
          },
          {
            id: `exc-4`,
            badge: `NIO.2`,
            layout: `split`,
            question: `How should you read large files safely using modern Java NIO.2?`,
            summary: `Avoid loading multi-gigabyte files into memory with Files.readAllLines(); stream lines lazily with Files.lines() inside try-with-resources so the underlying OS file handle closes deterministically.`,
            bullets: [
              `<strong>Files.readAllLines(path):</strong> Eagerly reads the entire file into a <span class="inline-code">List&lt;String&gt;</span>—dangerous for large logs.`,
              `<strong>Files.lines(path):</strong> Returns a lazy <span class="inline-code">Stream&lt;String&gt;</span> backed by an open file channel. You MUST wrap it in <span class="inline-code">try-with-resources</span> or the file descriptor leaks until GC.`
            ],
            codeTitle: `StreamingLargeFiles.java`,
            code: `Path logPath = Path.of("/var/log/app/service.log");
try (Stream<String> lines = Files.lines(logPath, StandardCharsets.UTF_8)) {
  long errorCount = lines
      .filter(line -> line.contains("ERROR"))
      .count();
  System.out.println("Errors: " + errorCount);
}`
          }
        ],
        drill: {
          prompt: `Inside a try-with-resources block, the body throws IOException("read failed"), and the resource's close() throws IllegalStateException("close failed"). What does the caller catch?`,
          options: [
            `IllegalStateException("close failed"), while IOException is discarded.`,
            `IOException("read failed"), with IllegalStateException attached inside getSuppressed().`,
            `A RuntimeException wrapping both exceptions as its message.`,
            `Both exceptions are thrown sequentially, requiring two catch blocks.`
          ],
          correctIndex: 1,
          rationale: `try-with-resources preserves the primary exception thrown inside the try block (IOException) and attaches any exception thrown during close() via addSuppressed(), preventing close failures from masking the root cause.`
        }
      },

      {
        id: `collections-generics`,
        num: `03`,
        title: `Collections & Generics`,
        headlineHtml: `Collections &amp; <strong>Generics</strong>`,
        versionTag: `Java 8–21`,
        lede: `Master collection complexity trade-offs, trace HashMap hashing and Java 8+ Red-Black treeification, enforce equals/hashCode invariants, and apply the PECS rule for wildcard generics.`,
        tags: [`Big-O Complexity`, `HashMap Internals`, `Treeification`, `Comparable`, `PECS Wildcards`],
        schematic: {
          title: `HashMap Internal Architecture (Java 8+)`,
          subtitle: `Bit-spread hashing, bucket array indexing, collision chaining, and treeification at threshold 8`,
          type: `hashmap-buckets`
        },
        topics: [
          {
            id: `col-1`,
            badge: `Complexity`,
            layout: `table`,
            question: `When should I choose ArrayList vs. LinkedList, or HashSet vs. TreeSet?`,
            summary: `ArrayList dominates general list workloads thanks to contiguous CPU cache locality; LinkedList only shines if you already hold a ListIterator at the insertion point (for queues, prefer ArrayDeque). HashSet gives O(1) lookup, whereas TreeSet maintains sorted order in O(log n).`,
            tableHeaders: [`Collection`, `Backing Structure`, `Get(i)`, `Add End`, `Contains / Lookup`, `Ordering &amp; Nulls`],
            tableRows: [
              [`ArrayList`, `Resizable Object[] array`, `O(1)`, `O(1) amortized`, `O(n)`, `Insertion order; allows nulls`],
              [`LinkedList`, `Doubly-linked Nodes`, `O(n)`, `O(1)`, `O(n)`, `Insertion order; high memory overhead (24B/node)`],
              [`HashSet`, `HashMap<E, PRESENT>`, `N/A`, `O(1) avg`, `O(1) avg`, `Unordered; allows one null`],
              [`LinkedHashSet`, `HashMap + doubly-linked list`, `N/A`, `O(1) avg`, `O(1) avg`, `Predictable insertion order`],
              [`TreeSet`, `Red-Black Tree (TreeMap)`, `N/A`, `O(log n)`, `O(log n)`, `Sorted (Comparable/Comparator); no nulls`]
            ],
            callout: {
              tone: `info`,
              title: `Why ArrayList Beats LinkedList Even for Mid-List Inserts`,
              text: `Even though LinkedList node relinking is O(1), traversing to index i is O(n) with random pointer chasing (CPU cache misses). Meanwhile, ArrayList shifts elements via native intrinsics (System.arraycopy) on contiguous memory. For FIFO queues or stacks, use ArrayDeque.`
            }
          },
          {
            id: `col-2`,
            badge: `Internals`,
            layout: `steps`,
            question: `How does HashMap work internally (hashing, collisions, and the equals/hashCode contract)?`,
            summary: `HashMap spreads key hash bits to reduce low-bit collisions, indexes into a power-of-two Node[] table via bitwise AND, chains collisions, and converts buckets to balanced Red-Black trees when chains grow long.`,
            steps: [
              { num: `01`, text: `<strong>Hash Spreading:</strong> Computes <span class="inline-code">(h = key.hashCode()) ^ (h >>> 16)</span> so high bits influence the bucket index even when the table capacity <span class="inline-code">n</span> is small.` },
              { num: `02`, text: `<strong>Bucket Index:</strong> Maps hash to slot using <span class="inline-code">(n - 1) &amp; hash</span>. Because <span class="inline-code">n</span> is always a power of two (default 16), bitwise AND is faster than modulo.` },
              { num: `03`, text: `<strong>Collision &amp; Equality Check:</strong> If the bucket is occupied, traverses nodes checking <span class="inline-code">node.hash == hash &amp;&amp; (node.key == key || key.equals(node.key))</span>. If equal, overwrites the value.` },
              { num: `04`, text: `<strong>Java 8+ Treeification:</strong> When a single bucket reaches <span class="inline-code">TREEIFY_THRESHOLD = 8</span> and table capacity is at least <span class="inline-code">MIN_TREEIFY_CAPACITY = 64</span>, the linked list converts to a Red-Black Tree—improving worst-case lookup from O(n) to O(log n).` },
              { num: `05`, text: `<strong>Resizing (Rehashing):</strong> When size exceeds <span class="inline-code">capacity * loadFactor (0.75)</span>, capacity doubles. Nodes either stay at index <span class="inline-code">i</span> or shift to <span class="inline-code">i + oldCap</span> based on one bit check.` }
            ],
            callout: {
              tone: `warn`,
              title: `The equals / hashCode Contract & Mutable Key Bug`,
              text: `Rule: If a.equals(b) is true, a.hashCode() MUST equal b.hashCode(). Never mutate fields used in hashCode() after inserting a key into a HashMap/HashSet—the entry stays in the old bucket and becomes unreachable ("memory leak").`
            },
            codeTitle: `EqualsHashCodeContract.java`,
            code: `// Java 16+ record automatically generates correct immutable equals & hashCode
public record AccountKey(String tenantId, long accountNo) {}

// Classic class equivalent: always override BOTH equals and hashCode together
public final class LegacyKey {
  private final String id;
  public LegacyKey(String id) { this.id = Objects.requireNonNull(id); }

  @Override public boolean equals(Object o) {
    return (this == o) || (o instanceof LegacyKey other && id.equals(other.id));
  }
  @Override public int hashCode() { return Objects.hash(id); }
}`
          },
          {
            id: `col-3`,
            badge: `Ordering`,
            layout: `table`,
            question: `What is the difference between Comparable and Comparator?`,
            summary: `Comparable defines a class's single natural ordering inside the domain type itself; Comparator defines external, composable sort strategies without modifying the target class.`,
            tableHeaders: [`Feature`, `Comparable<T>`, `Comparator<T>`],
            tableRows: [
              [`Package &amp; Method`, `java.lang.Comparable — int compareTo(T o)`, `java.util.Comparator — int compare(T o1, T o2)`],
              [`Coupling`, `Intrusive: target class must implement it`, `External: can create many strategies independently`],
              [`Modern Composition`, `Single natural order (e.g., String, LocalDate)`, `Comparator.comparing(User::lastName).thenComparingInt(User::age)`],
              [`Null Handling`, `Throws NPE unless custom-coded`, `Comparator.nullsFirst(...) / nullsLast(...)`]
            ],
            codeTitle: `ComparatorComposition.java`,
            code: `List<Employee> sorted = employees.stream()
    .sorted(Comparator.comparing(Employee::department)
        .thenComparing(Employee::salary, Comparator.reverseOrder())
        .thenComparing(Employee::name, String.CASE_INSENSITIVE_ORDER))
    .toList();`
          },
          {
            id: `col-4`,
            badge: `Generics`,
            layout: `split`,
            question: `How do Generics wildcards (? extends T vs. ? super T) work?`,
            summary: `Java generics are invariant (List<Integer> is NOT a List<Number>) and undergo type erasure at compile time. Bounded wildcards restore flexibility via Joshua Bloch's PECS rule: Producer Extends, Consumer Super.`,
            bullets: [
              `<strong>Upper Bounded (<span class="inline-code">? extends T</span> — Producer):</strong> Use when you <em>read</em> <span class="inline-code">T</span> values out of a structure. You cannot add elements (except <span class="inline-code">null</span>) because the exact subtype is unknown.`,
              `<strong>Lower Bounded (<span class="inline-code">? super T</span> — Consumer):</strong> Use when you <em>write</em> <span class="inline-code">T</span> values into a structure (e.g., adding <span class="inline-code">Integer</span> to a <span class="inline-code">List&lt;? super Integer&gt;</span>). Reading returns only <span class="inline-code">Object</span>.`,
              `<strong>Type Erasure:</strong> Generic type arguments are erased to <span class="inline-code">Object</span> (or their bound) in bytecode, which is why <span class="inline-code">new T()</span> and <span class="inline-code">obj instanceof List&lt;String&gt;</span> are illegal.`
            ],
            codeTitle: `PecsWildcardCopy.java`,
            code: `// PECS in action (like Collections.copy):
// 'src' produces T values -> extends; 'dest' consumes T values -> super
public static <T> void copyAll(List<? extends T> src, List<? super T> dest) {
  for (T item : src) {
    dest.add(item);
  }
}

List<Integer> ints = List.of(1, 2, 3);
List<Number> nums = new ArrayList<>();
copyAll(ints, nums); // Valid: Integer extends Number, Number is super of Integer`
          }
        ],
        drill: {
          prompt: `You write a method void addDefaults(List<? extends Number> list) and call list.add(42). What happens?`,
          options: [
            `Compiles and adds Integer.valueOf(42) cleanly.`,
            `Fails to compile because ? extends Number could be a List<Double> at runtime.`,
            `Compiles, but throws ArrayStoreException at runtime.`,
            `Compiles only if 42 is cast to (Number) 42.`
          ],
          correctIndex: 1,
          rationale: `Under PECS, '? extends Number' is a Producer, not a Consumer. The compiler rejects list.add(42) because the caller might pass a List<Double> or List<BigDecimal>; to add Integers safely, use List<? super Integer>.`
        }
      },

      {
        id: `functional-streams`,
        num: `04`,
        title: `Functional Programming & Streams`,
        headlineHtml: `Functional Programming &amp; <strong>Streams</strong>`,
        versionTag: `Java 8–21`,
        lede: `Build declarative data pipelines with the four core functional interfaces, understand lazy stream evaluation and flatMap flattening, and eliminate NullPointerExceptions with idiomatic Optional chains.`,
        tags: [`Functional Interfaces`, `Lazy Streams`, `map vs flatMap`, `Collectors`, `Optional`],
        topics: [
          {
            id: `fp-1`,
            badge: `Interfaces`,
            layout: `table`,
            question: `What are the four core functional interfaces (Predicate, Function, Consumer, Supplier)?`,
            summary: `Located in java.util.function, these four Single Abstract Method (SAM) interfaces serve as the building blocks for lambdas, method references, and the Stream API.`,
            tableHeaders: [`Interface`, `Abstract Method`, `Signature`, `Composition / Helpers`, `Primary Stream Role`],
            tableRows: [
              [`Predicate<T>`, `test(T t)`, `T -> boolean`, `and(), or(), negate()`, `filter(), anyMatch(), removeIf()`],
              [`Function<T, R>`, `apply(T t)`, `T -> R`, `andThen(), compose()`, `map(), Collectors.toMap()`],
              [`Consumer<T>`, `accept(T t)`, `T -> void`, `andThen()`, `forEach(), peek(), Map.forEach()`],
              [`Supplier<T>`, `get()`, `() -> T`, `None`, `Stream.generate(), Optional.orElseGet()`]
            ],
            callout: {
              tone: `info`,
              title: `Avoid Autoboxing with Primitive Specializations`,
              text: `In tight numerical loops, use IntPredicate, IntFunction, ToIntFunction, or IntStream / LongStream / DoubleStream instead of Stream<Integer> to eliminate Integer boxing overhead.`
            }
          },
          {
            id: `fp-2`,
            badge: `Pipelines`,
            layout: `split`,
            question: `What is the difference between intermediate and terminal operations in Streams?`,
            summary: `Intermediate operations are lazy transformations that return a new Stream and execute nothing on their own; terminal operations trigger pipeline traversal, fuse loops, and produce a result or side effect—after which the Stream is consumed.`,
            bullets: [
              `<strong>Intermediate (Lazy):</strong> <span class="inline-code">filter</span>, <span class="inline-code">map</span>, <span class="inline-code">flatMap</span>, <span class="inline-code">distinct</span>, <span class="inline-code">sorted</span>, <span class="inline-code">limit</span>. Note: <span class="inline-code">sorted()</span> and <span class="inline-code">distinct()</span> are <em>stateful</em> intermediate operations that buffer elements.`,
              `<strong>Terminal (Eager Trigger):</strong> <span class="inline-code">toList()</span> (Java 16+ unmodifiable), <span class="inline-code">collect()</span>, <span class="inline-code">reduce()</span>, <span class="inline-code">count()</span>, <span class="inline-code">findFirst()</span>, <span class="inline-code">anyMatch()</span>.`,
              `<strong>Short-Circuiting &amp; Single-Use:</strong> Operations like <span class="inline-code">findFirst()</span> or <span class="inline-code">anyMatch()</span> stop immediately once satisfied. Reusing a closed Stream throws <span class="inline-code">IllegalStateException</span>.`
            ],
            codeTitle: `StreamGroupingAndLaziness.java`,
            code: `// Lazy pipeline: 'map' only runs on elements passing 'filter', up to limit(2)
List<String> topEmails = users.stream()
    .filter(User::active)
    .map(u -> u.email().toLowerCase(Locale.ROOT))
    .limit(2)
    .toList();

// Grouping + downstream reduction
Map<String, Double> avgSalaryByDept = employees.stream()
    .collect(Collectors.groupingBy(
        Employee::department,
        Collectors.averagingDouble(Employee::salary)));`
          },
          {
            id: `fp-3`,
            badge: `Transform`,
            layout: `split`,
            question: `How does map() differ from flatMap()?`,
            summary: `map() performs a 1-to-1 transformation (wrapping nested collections as Stream<List<T>>), whereas flatMap() performs a 1-to-Many transformation and flattens all inner streams into a single Stream<T>.`,
            bullets: [
              `<strong>map(T -> R):</strong> Preserves element count. Transforming <span class="inline-code">Order -> List&lt;Item&gt;</span> yields <span class="inline-code">Stream&lt;List&lt;Item&gt;&gt;</span>.`,
              `<strong>flatMap(T -> Stream&lt;R&gt;):</strong> Unpacks zero, one, or many items per input element into a flat <span class="inline-code">Stream&lt;Item&gt;</span>. Also great in <span class="inline-code">Optional.flatMap</span> to avoid nested <span class="inline-code">Optional&lt;Optional&lt;T&gt;&gt;</span>.`
            ],
            codeTitle: `MapVsFlatMap.java`,
            code: `// Nested: Stream<List<String>>
Stream<List<String>> nested = orders.stream().map(Order::itemSkus);

// Flattened: Stream<String> of unique SKUs across all orders
List<String> allUniqueSkus = orders.stream()
    .flatMap(order -> order.itemSkus().stream())
    .distinct()
    .toList();`
          },
          {
            id: `fp-4`,
            badge: `Null Safety`,
            layout: `split`,
            question: `How do I use Optional properly without calling .get() blindly?`,
            summary: `Treat Optional strictly as a return type representing "possibly absent" results, and chain map(), flatMap(), filter(), orElseGet(), or orElseThrow() instead of calling isPresent() + get().`,
            bullets: [
              `<strong>Never call raw .get():</strong> If empty, it throws <span class="inline-code">NoSuchElementException</span>—no better than <span class="inline-code">NullPointerException</span>. Use <span class="inline-code">orElseThrow(() -> new NotFoundException(...))</span>.`,
              `<strong>orElse() vs. orElseGet():</strong> <span class="inline-code">orElse(fallback)</span> <em>eagerly evaluates</em> its argument even when the Optional is non-empty! Use <span class="inline-code">orElseGet(Supplier)</span> for DB calls or object creation.`,
              `<strong>Where NOT to use Optional:</strong> Do not use it for entity fields (not Serializable), constructor/method parameters (prefer overloading), or collections (return <span class="inline-code">List.of()</span> instead of <span class="inline-code">Optional&lt;List&gt;</span>).`
            ],
            callout: {
              tone: `warn`,
              title: `Common Bug — Optional.of(nullable) vs. Optional.ofNullable(nullable)`,
              text: `Optional.of(null) throws NullPointerException immediately! Always use Optional.ofNullable(val) when wrapping values from legacy APIs or maps that may return null.`
            },
            codeTitle: `IdiomaticOptional.java`,
            code: `String city = findUserById(userId)
    .flatMap(User::address)                 // Unwraps Optional<Address>
    .map(Address::city)
    .filter(c -> !c.isBlank())
    .orElseGet(() -> loadDefaultCity());    // Lazy: only invoked if empty

// Java 9+ ifPresentOrElse
findUserById(userId).ifPresentOrElse(
    user -> auditLogin(user),
    () -> log.warn("Unknown user {}", userId));`
          }
        ],
        drill: {
          prompt: `What happens when Optional.of("token").orElse(fetchRemoteFallback()) executes?`,
          options: [
            `fetchRemoteFallback() is skipped because the Optional already holds "token".`,
            `fetchRemoteFallback() STILL executes eagerly, and its return value is then discarded.`,
            `A CompilationError occurs because orElse requires a Supplier.`,
            `The Optional replaces "token" with the result of fetchRemoteFallback().`
          ],
          correctIndex: 1,
          rationale: `Java evaluates method arguments before calling orElse(T other), so fetchRemoteFallback() runs unconditionally! Use .orElseGet(this::fetchRemoteFallback) whenever the fallback has cost or side effects.`
        }
      },

      {
        id: `multithreading`,
        num: `05`,
        title: `Multithreading & Concurrency`,
        headlineHtml: `Multithreading &amp; <strong>Concurrency</strong>`,
        versionTag: `Java 5–21+`,
        lede: `Coordinate concurrent tasks safely using the Java Memory Model, lock-free CAS atomics, CompletableFuture composition, and Java 21+ Virtual Threads for high-throughput I/O.`,
        tags: [`Runnable / Callable`, `JMM & Atomics`, `ExecutorService`, `CompletableFuture`, `Virtual Threads`],
        schematic: {
          title: `Platform Threads (1:1 OS) vs. Virtual Threads (Java 21+ M:N)`,
          subtitle: `How virtual threads unmount from carrier OS threads during blocking I/O`,
          type: `virtual-threads`
        },
        topics: [
          {
            id: `conc-1`,
            badge: `Task Model`,
            layout: `table`,
            question: `What is the difference between extending Thread and implementing Runnable/Callable?`,
            summary: `Implementing Runnable or Callable separates the task unit from the execution engine (Thread or ExecutorService), avoids Java's single-inheritance restriction, and allows returning values or checked exceptions with Callable.`,
            tableHeaders: [`Approach`, `Return Value`, `Checked Exceptions`, `Inheritance Impact`, `Verdict`],
            tableRows: [
              [`extends Thread`, `void (none)`, `Cannot declare`, `Consumes sole superclass slot`, `Avoid — tightly couples task & thread`],
              [`implements Runnable`, `void (none)`, `Must handle inside run()`, `Free to extend another class`, `Standard for fire-and-forget tasks & lambdas`],
              [`implements Callable<V>`, `Returns V via Future<V>`, `May throw Exception`, `Free to extend another class`, `Standard for async computations returning results`]
            ],
            callout: {
              tone: `warn`,
              title: `Classic Gotcha — Calling run() vs. start()`,
              text: `Calling thread.run() directly executes the body synchronously on the CURRENT calling thread. Only thread.start() asks the JVM to schedule a new concurrent thread.`
            }
          },
          {
            id: `conc-2`,
            badge: `Safety`,
            layout: `table`,
            question: `How do synchronized, volatile, and Atomic classes prevent race conditions?`,
            summary: `Race conditions require both visibility and mutual exclusion (or atomic hardware CAS). synchronized/ReentrantLock enforce mutual exclusion + happens-before visibility; volatile enforces visibility only; Atomic* uses lock-free Compare-And-Swap.`,
            tableHeaders: [`Mechanism`, `Visibility`, `Atomicity`, `Blocking?`, `Best For`],
            tableRows: [
              [`volatile`, `Yes (main memory)`, `No (single read/write only)`, `No`, `Boolean shutdown flags, double-checked locking reference`],
              [`synchronized`, `Yes (monitor unlock -> lock)`, `Yes (critical section)`, `Yes (OS mutex)`, `Simple invariants spanning multiple fields`],
              [`ReentrantLock`, `Yes`, `Yes`, `Configurable (tryLock)`, `Timeouts, interruptible lock waits, fair queues, Conditions`],
              [`AtomicInteger / LongAdder`, `Yes (volatile value)`, `Yes (CPU CAS instruction)`, `No (lock-free)`, `Counters, sequence generators (LongAdder under heavy contention)`]
            ],
            codeTitle: `ConcurrencySafetyPatterns.java`,
            code: `// 1. Thread-safe Double-Checked Locking requires 'volatile'
public final class ConfigHolder {
  private static volatile ConfigHolder instance;
  private ConfigHolder() {}
  public static ConfigHolder getInstance() {
    if (instance == null) {
      synchronized (ConfigHolder.class) {
        if (instance == null) instance = new ConfigHolder();
      }
    }
    return instance;
  }
}

// 2. High-contention counter: LongAdder stripes cells to cut CAS retries
private final LongAdder requestCount = new LongAdder();
public void recordHit() { requestCount.increment(); }`
          },
          {
            id: `conc-3`,
            badge: `Async`,
            layout: `split`,
            question: `How do ExecutorService and CompletableFuture simplify async tasks?`,
            summary: `ExecutorService replaces ad-hoc thread creation with bounded thread pools and lifecycle shutdown; CompletableFuture enables non-blocking DAG pipelines (chaining, combining, and error recovery).`,
            bullets: [
              `<strong>ThreadPoolExecutor Hygiene:</strong> Avoid unbounded queues in high-traffic services—prefer explicit bounded <span class="inline-code">ThreadPoolExecutor</span> with <span class="inline-code">CallerRunsPolicy</span> backpressure and graceful <span class="inline-code">shutdown()</span> + <span class="inline-code">awaitTermination()</span>.`,
              `<strong>thenApply vs. thenCompose:</strong> Use <span class="inline-code">thenApply</span> for synchronous transformations (<span class="inline-code">T -> U</span>) and <span class="inline-code">thenCompose</span> for dependent async calls (<span class="inline-code">T -> CompletableFuture&lt;U&gt;</span>, equivalent to <span class="inline-code">flatMap</span>).`,
              `<strong>Custom Executors:</strong> Always pass a dedicated <span class="inline-code">Executor</span> to <span class="inline-code">supplyAsync(fn, pool)</span> for blocking I/O so you don't starve the shared <span class="inline-code">ForkJoinPool.commonPool()</span>.`
            ],
            codeTitle: `CompletableFuturePipeline.java`,
            code: `CompletableFuture<OrderSummary> summary =
    CompletableFuture.supplyAsync(() -> userClient.fetch(userId), ioPool)
        .thenCompose(user ->
            CompletableFuture.supplyAsync(() -> orderClient.latest(user.id()), ioPool)
                .thenCombine(
                    CompletableFuture.supplyAsync(() -> promoClient.active(user.tier()), ioPool),
                    (order, promo) => new OrderSummary(user, order, promo)))
        .orTimeout(2, TimeUnit.SECONDS)
        .exceptionally(ex -> OrderSummary.fallback(userId, ex));`
          },
          {
            id: `conc-4`,
            badge: `Java 21+`,
            layout: `split`,
            question: `What are Virtual Threads (Java 21+) and when are they useful?`,
            summary: `Virtual Threads (Project Loom, JEP 444) are lightweight, JVM-managed threads that require kilobytes instead of megabytes and automatically unmount from OS carrier threads during blocking I/O—delivering async scalability with simple blocking code.`,
            bullets: [
              `<strong>Massive Concurrency for I/O:</strong> You can spawn hundreds of thousands of virtual threads (<span class="inline-code">Executors.newVirtualThreadPerTaskExecutor()</span>) without tuning complex thread pools.`,
              `<strong>Not Faster for CPU-Bound Work:</strong> Virtual threads don't create extra CPU cores. Use platform threads / <span class="inline-code">ForkJoinPool</span> for pure CPU crunching.`,
              `<strong>Avoid Thread Pinning &amp; Pooling:</strong> Never pool virtual threads—create one per task. In Java 21–23, holding a <span class="inline-code">synchronized</span> monitor across blocking I/O pins the carrier thread; prefer <span class="inline-code">ReentrantLock</span> (fixed in Java 24 JEP 491). Also prefer <span class="inline-code">ScopedValue</span> over heavy <span class="inline-code">ThreadLocal</span> caches.`
            ],
            codeTitle: `VirtualThreadsServer.java`,
            code: `try (var executor = Executors.newVirtualThreadPerTaskExecutor()) {
  List<Future<String>> results = urls.stream()
      .map(url => executor.submit(() -> httpClient.get(url))) // Blocking call unmounts cleanly
      .toList();

  for (Future<String> f : results) {
    processResponse(f.get());
  }
}`
          }
        ],
        drill: {
          prompt: `Which workload benefits MOST from replacing a fixed 32-thread pool with Java 21 Virtual Threads?`,
          options: [
            `A tight matrix multiplication loop computing SHA-256 hashes in memory.`,
            `A microservice handling 10,000 concurrent requests that each wait on 3 sequential HTTP/SQL calls.`,
            `A single-threaded desktop UI event dispatch loop.`,
            `Reducing the CPU time of an unindexed database query.`
          ],
          correctIndex: 1,
          rationale: `Virtual threads dramatically increase throughput for I/O-bound workloads with high concurrency because blocking sockets/locks unmount the virtual thread from its OS carrier thread, freeing the carrier to run thousands of other tasks.`
        }
      },

      {
        id: `modern-java`,
        num: `06`,
        title: `Modern Java 11–21+`,
        headlineHtml: `Modern Java <strong>11 to 21+</strong>`,
        versionTag: `LTS 11 / 17 / 21`,
        lede: `Adopt expressive, type-safe language features across Java's LTS milestones: var inference boundaries, immutable Records, Sealed domain hierarchies, Pattern Matching in switch, and Text Blocks.`,
        tags: [`var Inference`, `Records`, `Sealed Classes`, `Pattern Matching`, `LTS Milestones`],
        topics: [
          {
            id: `mod-1`,
            badge: `Java 10/11`,
            layout: `split`,
            question: `Where can and can't I use the var keyword?`,
            summary: `var performs compile-time local variable type inference (Java stays strictly statically typed), reducing noise on long generic types while keeping public APIs explicit.`,
            bullets: [
              `<strong>Allowed:</strong> Local variables with immediate initializers, enhanced <span class="inline-code">for (var entry : map.entrySet())</span>, traditional loop counters, <span class="inline-code">try (var stream = ...)</span>, and Java 11 lambda parameters (<span class="inline-code">(@NonNull var x, var y) -> ...</span>) when annotations are needed.`,
              `<strong>Forbidden:</strong> Class fields/instance variables, method parameters, return types, uninitialized locals (<span class="inline-code">var x;</span>), <span class="inline-code">null</span> initializers (<span class="inline-code">var x = null;</span>), and array initializers (<span class="inline-code">var a = {1, 2};</span>).`,
              `<strong>Readability Rule:</strong> Use <span class="inline-code">var</span> when the right-hand side reveals the type clearly (<span class="inline-code">new ArrayList&lt;Order&gt;()</span>); avoid it when obscuring return types like <span class="inline-code">var r = service.fetch();</span>.`
            ],
            codeTitle: `VarUsageBoundaries.java`,
            code: `// VALID
var ordersById = new HashMap<Long, List<Order>>(); // Clear RHS type
try (var reader = Files.newBufferedReader(path)) { ... }
BiFunction<Integer, Integer, Integer> add = (var a, var b) -> a + b;

// INVALID (Compile Errors)
// private var count = 0;           // Cannot use on fields
// public var findUser(var id) {}   // Cannot use on params or return types
// var empty = null;                // Cannot infer type from null`
          },
          {
            id: `mod-2`,
            badge: `Java 16+`,
            layout: `split`,
            question: `How do Records reduce boilerplate code for data classes?`,
            summary: `Records declare transparent, shallowly immutable data carriers in one line—automatically generating final fields, canonical constructor, accessor methods (name(), not getName()), equals, hashCode, and toString.`,
            bullets: [
              `<strong>Implicitly Final &amp; Extends Record:</strong> A <span class="inline-code">record</span> cannot extend another class (nor be extended), though it can implement interfaces.`,
              `<strong>Compact Constructors:</strong> Validate invariants or perform defensive copies (<span class="inline-code">List.copyOf</span>) without repeating field assignments.`,
              `<strong>Serialization Safety:</strong> Unlike normal classes, deserializing a Record invokes its canonical constructor—preventing invalid-state injection.`
            ],
            codeTitle: `CompactRecordValidation.java`,
            code: `public record Money(BigDecimal amount, Currency currency) {
  // Compact constructor: parameters are implicit and assigned automatically after block
  public Money {
    Objects.requireNonNull(amount, "amount required");
    Objects.requireNonNull(currency, "currency required");
    if (amount.signum() < 0) {
      throw new IllegalArgumentException("Negative amount: " + amount);
    }
  }
}

public record Invoice(String id, List<Money> lines) {
  public Invoice {
    lines = List.copyOf(lines); // Defensive immutable copy
  }
}`
          },
          {
            id: `mod-3`,
            badge: `Java 17 & 21`,
            layout: `split`,
            question: `How do Sealed Classes and Pattern Matching in switch work together?`,
            summary: `Sealed interfaces/classes restrict which subtypes may implement or extend them (permits), unlocking algebraic data types where switch pattern matching checks exhaustiveness at compile time with no default branch needed.`,
            bullets: [
              `<strong>Sealed Hierarchies (Java 17):</strong> Every permitted direct subclass must explicitly declare itself <span class="inline-code">final</span>, <span class="inline-code">sealed</span>, or <span class="inline-code">non-sealed</span>.`,
              `<strong>Pattern Matching &amp; Record Deconstruction (Java 21):</strong> Switch expressions match types, deconstruct record components inline, support <span class="inline-code">when</span> guard clauses, and handle <span class="inline-code">case null</span> directly without throwing NPE first.`,
              `<strong>Compile-Time Safety:</strong> If a team member adds a new <span class="inline-code">permits</span> subtype later, every switch without <span class="inline-code">default</span> immediately fails to compile until updated.`
            ],
            codeTitle: `SealedExhaustiveSwitch.java`,
            code: `public sealed interface Payment permits CardPayment, BankTransfer, Wallet {}
public record CardPayment(String last4, YearMonth expiry) implements Payment {}
public record BankTransfer(String iban, BigDecimal fee) implements Payment {}
public record Wallet(String provider) implements Payment {}

static String describe(Payment payment) {
  return switch (payment) {
    case null -> "No payment method";
    case CardPayment(var last4, var exp) when exp.isBefore(YearMonth.now()) ->
        "Expired card *" + last4;
    case CardPayment(var last4, _) -> "Card ending " + last4;
    case BankTransfer(var iban, var fee) -> "IBAN transfer (fee " + fee + ")";
    case Wallet(var provider) -> "Wallet: " + provider;
  }; // Exhaustive: no 'default' required!
}`
          },
          {
            id: `mod-4`,
            badge: `LTS Summary`,
            layout: `table`,
            question: `Which other high-impact features landed between Java 11 and Java 21+?`,
            summary: `Key ergonomic and library upgrades commonly asked in modern Java interviews.`,
            tableHeaders: [`Feature`, `LTS Version`, `Key Benefit`],
            tableRows: [
              [`HttpClient (java.net.http)`, `Java 11`, `Built-in HTTP/2, WebSocket, and async CompletableFuture support`],
              [`Switch Expressions (-> yield)`, `Java 14`, `No accidental fall-through; returns values cleanly`],
              [`Text Blocks (""")`, `Java 15`, `Clean multi-line JSON/SQL literals with automatic incidental indentation stripping`],
              [`Pattern Matching instanceof`, `Java 16`, `if (obj instanceof String s && !s.isEmpty()) eliminates redundant cast`],
              [`SequencedCollection`, `Java 21`, `Unified getFirst(), getLast(), reversed() across List, Deque, LinkedHashSet`]
            ]
          }
        ],
        drill: {
          prompt: `Why do teams omit the 'default' branch when switching over a sealed interface in Java 21?`,
          options: [
            `Switch expressions in Java 21 no longer allow a default branch.`,
            `Because the compiler verifies exhaustiveness against all permitted subtypes, turning future missing cases into compile-time errors.`,
            `Omitting default makes the switch execute in parallel.`,
            `Pattern matching throws NullPointerException only when default is present.`
          ],
          correctIndex: 1,
          rationale: `Exhaustive switching over a sealed hierarchy makes the compiler enforce that every permitted subtype is handled—meaning adding a new subtype later automatically flags every switch site that needs updating.`
        }
      },

      {
        id: `memory-gc`,
        num: `07`,
        title: `Memory Management & GC`,
        headlineHtml: `Memory Management &amp; <strong>Garbage Collection</strong>`,
        versionTag: `JVM Tuning`,
        lede: `Trace how short-lived objects allocate and promote across Heap generations, compare G1GC with sub-millisecond Generational ZGC, and diagnose real-world Java memory leaks.`,
        tags: [`Generational Heap`, `Object Promotion`, `G1GC vs ZGC`, `Memory Leaks`, `Heap Dumps`],
        schematic: {
          title: `Generational Heap & Object Promotion Pipeline`,
          subtitle: `TLAB allocation in Eden, Survivor copying (S0/S1), and Tenured Old Gen promotion`,
          type: `gc-promotion`
        },
        topics: [
          {
            id: `gc-1`,
            badge: `Lifecycle`,
            layout: `steps`,
            question: `How are objects promoted from Young Generation to Old Generation?`,
            summary: `Built on the Weak Generational Hypothesis (most objects die almost immediately), the JVM isolates fast Minor GCs in Young Gen and only promotes long-lived survivors to Old Gen.`,
            steps: [
              { num: `01`, text: `<strong>TLAB Fast Allocation (Eden):</strong> Each thread gets a Thread-Local Allocation Buffer inside Eden so object creation is a lock-free pointer bump.` },
              { num: `02`, text: `<strong>Minor GC (Evacuation):</strong> When Eden fills, reachable objects are copied to Survivor <span class="inline-code">S0</span> (or <span class="inline-code">S1</span>), and dead objects are simply reclaimed en masse without scanning.` },
              { num: `03`, text: `<strong>Survivor Ping-Pong &amp; Aging:</strong> On subsequent Minor GCs, live objects copy between <span class="inline-code">S0</span> and <span class="inline-code">S1</span>, incrementing their age counter in the object mark word.` },
              { num: `04`, text: `<strong>Tenuring Promotion:</strong> When age reaches <span class="inline-code">-XX:MaxTenuringThreshold</span> (max/default 15), or when Survivor space overflows (<span class="inline-code">TargetSurvivorRatio</span>), objects promote to Old Generation. Very large objects (e.g., >50% of a G1 region) allocate directly as Humongous regions.` }
            ]
          },
          {
            id: `gc-2`,
            badge: `Collectors`,
            layout: `table`,
            question: `What are the main differences between G1GC and ZGC?`,
            summary: `G1GC (default since Java 9) balances throughput and predictable 10–200ms pauses via region-based incremental compaction; ZGC (production in Java 15, Generational in Java 21) performs concurrent compaction with colored pointers and load barriers for sub-millisecond pauses regardless of heap size.`,
            tableHeaders: [`Dimension`, `G1GC (Default Java 9–21+)`, `ZGC / Generational ZGC (Java 21+)`],
            tableRows: [
              [`Pause Times`, `Typically 10ms–200ms STW (tunable via -XX:MaxGCPauseMillis=200)`, `Sub-millisecond (< 1ms STW), independent of multi-GB/TB heap size`],
              [`Compaction Model`, `Stop-the-World evacuation of selected regions`, `Concurrent relocation using colored pointers & load barriers`],
              [`Throughput &amp; Footprint`, `Lower CPU & memory overhead; strong all-around default`, `Slightly higher CPU/memory overhead for load barriers; excels at latency`],
              [`Generational Support`, `Generational by design (Young/Old regions)`, `Non-generational before 21; Generational via -XX:+UseZGC -XX:+ZGenerational (default in 23+)`],
              [`Ideal Workload`, `General enterprise microservices, balanced CPU/latency`, `Low-latency trading, real-time APIs, huge heaps (32GB–TB)`]
            ],
            codeTitle: `JvmGcFlagsReference.txt`,
            code: `# G1GC (Default) — target max pause and enable unified GC logging
java -Xms4g -Xmx4g -XX:+UseG1GC -XX:MaxGCPauseMillis=100 -Xlog:gc*:file=gc.log:time,uptime -jar app.jar

# Generational ZGC (Java 21) — ultra-low latency with generation separation
java -Xms16g -Xmx16g -XX:+UseZGC -XX:+ZGenerational -jar app.jar`
          },
          {
            id: `gc-3`,
            badge: `Diagnostics`,
            layout: `tiles`,
            question: `What are the most common causes of memory leaks in Java?`,
            summary: `A Java memory leak occurs when obsolete objects remain strongly reachable from GC roots, preventing garbage collection until Heap/Metaspace exhausts.`,
            tiles: [
              {
                title: `Unbounded Caches & Static Maps`,
                tag: `Classic Leak`,
                body: `Static Collections or in-memory Maps that grow indefinitely without eviction (use Caffeine with maxSize/TTL or WeakHashMap where appropriate).`
              },
              {
                title: `ThreadLocal in Pooled Threads`,
                tag: `Very Common`,
                body: `Web servers reuse worker threads. Failing to call threadLocal.remove() in a finally block pins request payloads for the entire lifetime of the thread pool.`
              },
              {
                title: `Unclosed Streams & Listeners`,
                tag: `Resource Pinning`,
                body: `Forgetting try-with-resources on JDBC/file handles, or registering event listeners/callbacks without deregistering them.`
              },
              {
                title: `Inner Classes & Broken Keys`,
                tag: `Subtle Reachability`,
                body: `Non-static inner classes hold an implicit 'this$' reference to the outer instance. Mutable keys in HashMap become unreachable to remove() while staying pinned in buckets.`
              }
            ],
            callout: {
              tone: `success`,
              title: `Triage Workflow: From Symptom to Root Cause`,
              text: `1) Inspect allocation & GC pause trends via jstat -gcutil <pid> 1000 or GC logs. 2) Trigger a heap dump on OOM (-XX:+HeapDumpOnOutOfMemoryError) or live via jcmd <pid> GC.heap_dump heap.hprof. 3) Open in Eclipse MAT / VisualVM and inspect the Dominator Tree & Path to GC Roots.`
            }
          },
          {
            id: `gc-memory-reel`,
            badge: `Animated Example`,
            layout: `memory-reel-frame`,
            question: `Visualize object movement through the Generational Heap`,
            summary: `Play the lifecycle from Eden allocation through Minor GC, Survivor aging, and promotion into Old Generation.`
          }
        ],
        drill: {
          prompt: `A Spring web service experiences steadily climbing Old Gen usage after every HTTP request, even though each request allocates only small DTOs. What is the most likely culprit?`,
          options: [
            `Using StringBuilder instead of StringBuffer inside controller methods.`,
            `A ThreadLocal user-context object that is set in a servlet filter without calling .remove() in finally.`,
            `Using G1GC instead of SerialGC for a 4GB heap.`,
            `Creating local Record instances inside service methods.`
          ],
          correctIndex: 1,
          rationale: `Because Tomcat/Jetty thread pools reuse worker threads indefinitely, any ThreadLocal value left behind without .remove() remains strongly reachable from the worker Thread's ThreadLocalMap, leaking request data into Old Gen.`
        }
      },

      {
        id: `enterprise-design`,
        num: `08`,
        title: `Enterprise Architecture & System Design`,
        headlineHtml: `Enterprise Architecture &amp; <strong>System Design</strong>`,
        versionTag: `Distributed Java`,
        lede: `Architect resilient Java backends using Hexagonal boundaries, Transactional Outbox consistency, Circuit Breakers & backpressure, Cache-Aside strategies, and trace propagation.`,
        tags: [`Hexagonal / DDD`, `Transactional Outbox`, `Saga Pattern`, `Resilience4j`, `Caching & Tracing`],
        schematic: {
          title: `Resilient Java Microservice & Transactional Outbox Architecture`,
          subtitle: `Eliminating dual-write failures with atomic DB + Outbox commits, Circuit Breakers, and Cache-Aside`,
          type: `enterprise-arch`
        },
        topics: [
          {
            id: `ent-1`,
            badge: `Boundaries`,
            layout: `split`,
            question: `Modular Monolith vs. Microservices, and how does Hexagonal Architecture keep Java codebases clean?`,
            summary: `Start with a well-modularized monolith when domain boundaries are still evolving; split into microservices only when independent scaling, fault isolation, or team autonomy justifies distributed complexity. Hexagonal (Ports & Adapters) architecture isolates pure domain logic from Spring/JPA/HTTP frameworks.`,
            bullets: [
              `<strong>Microservices Tax:</strong> Network latency, partial failures, distributed tracing, schema evolution, and eventual consistency. Never distribute a monolith without clear Bounded Contexts.`,
              `<strong>Hexagonal Core:</strong> Domain models and Use Case services depend ONLY on Java interfaces (Ports), never on <span class="inline-code">@Entity</span> JPA classes or Kafka clients. Infrastructure adapters implement those ports.`,
              `<strong>Fast Testing:</strong> Pure domain services unit-test in milliseconds without booting a Spring <span class="inline-code">ApplicationContext</span> or Docker container.`
            ],
            callout: {
              tone: `info`,
              title: `Rule of Thumb — Modular Monolith First`,
              text: `Use Spring Modulith or Java 9+ modules/package-private visibility to enforce strict module APIs inside one deployable JAR. When one module hits 10x traffic, extracting it into a standalone service is clean.`
            }
          },
          {
            id: `ent-2`,
            badge: `Consistency`,
            layout: `split`,
            question: `How do the Saga Pattern and Transactional Outbox solve distributed transactions?`,
            summary: `Two-Phase Commit (2PC/XA) creates tight coupling and availability bottlenecks across services. Instead, combine local ACID transactions + Transactional Outbox (to avoid dual-write bugs) with Sagas and idempotent consumers.`,
            bullets: [
              `<strong>The Dual-Write Bug:</strong> Calling <span class="inline-code">db.save(order)</span> then <span class="inline-code">kafka.send(event)</span> fails silently if the process crashes or Kafka times out between the two calls.`,
              `<strong>Transactional Outbox:</strong> Write the <span class="inline-code">Order</span> AND an <span class="inline-code">OutboxEvent</span> row in the <em>same</em> local ACID database transaction. A relay (or Debezium CDC) publishes outbox rows reliably to Kafka.`,
              `<strong>Idempotent Consumers:</strong> Because Outbox + Kafka delivers <em>at-least-once</em>, consumers track <span class="inline-code">processed_event_ids</span> (or use unique constraints) so duplicate messages are harmless.`,
              `<strong>Choreography vs. Orchestration Saga:</strong> Choreography reacts to domain events (decentralized); Orchestration uses a central coordinator state machine for complex multi-step workflows with compensating actions.`
            ],
            codeTitle: `TransactionalOutboxService.java`,
            code: `@Transactional
public OrderId placeOrder(CreateOrderCommand cmd) {
  Order order = Order.create(cmd.customerId(), cmd.items());
  orderRepository.save(order);

  // Committed atomically in the exact same DB transaction as the Order!
  OutboxEvent event = OutboxEvent.of(
      "Order", order.id().toString(), "OrderPlaced", serializer.toJson(order));
  outboxRepository.save(event);

  return order.id();
}`
          },
          {
            id: `ent-3`,
            badge: `Resilience`,
            layout: `table`,
            question: `How do Circuit Breakers, Retries, Bulkheads, and Rate Limiters protect Java services?`,
            summary: `Unchecked retries against an overloaded downstream service cause cascading outages ("retry storms"). Pair timeouts, bounded retries with jitter, circuit breaking, and bulkhead isolation.`,
            tableHeaders: [`Pattern`, `Mechanism`, `Key Configuration Advice`],
            tableRows: [
              [`Timeouts`, `Fail fast when a socket/query stalls`, `Always set connect + read timeouts; never use infinite defaults`],
              [`Retry + Jitter`, `Re-attempt transient 503/network errors`, `Exponential backoff + random jitter; ONLY on idempotent ops (or with Idempotency-Key)`],
              [`Circuit Breaker`, `Closed -> Open -> Half-Open state machine`, `Open on >50% failure rate; serve cached fallback or 503 immediately`],
              [`Bulkhead`, `Cap concurrent calls per dependency`, `Isolates a slow payment gateway so it can't exhaust threads for health/catalog APIs`],
              [`Rate Limiter`, `Token Bucket / Sliding Window quota`, `Protect origin DBs and enforce fair tenant SLAs at gateway & service level`]
            ],
            codeTitle: `Resilience4jDecoratorOrder.java`,
            code: `// Wrap innermost -> outermost: TimeLimiter -> CircuitBreaker -> Retry
Supplier<Quote> resilientCall = Decorators.ofSupplier(() -> pricingClient.fetch(sku))
    .withCircuitBreaker(pricingBreaker)
    .withRetry(transientRetry) // Retries only if breaker hasn't tripped open
    .withFallback(List.of(CallNotPermittedException.class, TimeoutException.class),
        ex -> Quote.cachedOrDefault(sku))
    .decorate();`
          },
          {
            id: `ent-4`,
            badge: `Scale & Ops`,
            layout: `split`,
            question: `What caching strategies and observability practices matter in high-throughput Java systems?`,
            summary: `Use Cache-Aside with stampede protection for read-heavy data, keep writes consistent via TTL + explicit invalidation, and propagate OpenTelemetry trace IDs without leaking ThreadLocals.`,
            bullets: [
              `<strong>Cache-Aside (Lazy Loading):</strong> Read Redis -> miss -> load DB -> populate Redis with TTL + slight jitter (prevents simultaneous mass expiration).`,
              `<strong>Cache Stampede Prevention:</strong> Coalesce concurrent cache misses for the same hot key (singleflight lock or Caffeine <span class="inline-code">AsyncLoadingCache</span>) so 500 threads don't stampede the DB simultaneously.`,
              `<strong>Observability (Three Pillars):</strong> Structured JSON logs with <span class="inline-code">traceId</span>/<span class="inline-code">spanId</span> (Micrometer Tracing + OpenTelemetry), RED metrics (Rate, Errors, Duration via Prometheus), and graceful health probes (<span class="inline-code">/actuator/health/liveness</span> vs <span class="inline-code">readiness</span>).`
            ]
          }
        ],
        drill: {
          prompt: `Your OrderService saves an Order to PostgreSQL and immediately calls kafkaTemplate.send(...). Under load, 0.2% of orders exist in PostgreSQL with no Kafka event emitted. How do you fix this reliably?`,
          options: [
            `Wrap kafkaTemplate.send() in a try-catch that retries 3 times in memory.`,
            `Switch from PostgreSQL to an in-memory HashMap.`,
            `Use the Transactional Outbox Pattern: persist the event into an outbox table within the same DB @Transactional boundary and publish asynchronously via a relay/CDC.`,
            `Make kafkaTemplate.send() run on a daemon Thread.`
          ],
          correctIndex: 2,
          rationale: `In-memory retries still lose events if the JVM crashes or OOMs right after the DB commit. The Transactional Outbox makes state mutation and event persistence atomic in one ACID transaction.`
        }
      },

      {
        id: `design-patterns`,
        num: `09`,
        title: `Design Patterns`,
        headlineHtml: `Idiomatic Java <strong>Design Patterns</strong>`,
        versionTag: `GoF + Modern Java`,
        lede: `Apply classic Creational, Structural, and Behavioral patterns in modern Java—understanding where JDK libraries use them and where lambdas, enums, and records replace boilerplate.`,
        tags: [`Creational`, `Structural`, `Behavioral`, `JDK Examples`, `SOLID Principles`],
        topics: [
          {
            id: `pat-1`,
            badge: `Interactive Matrix`,
            layout: `pattern-explorer`,
            question: `How do the core GoF patterns map to real JDK APIs and modern Java idioms?`,
            summary: `Select any pattern below to inspect its intent, real-world JDK/Spring usage, and modern Java implementation.`,
            patterns: [
              {
                id: `singleton`,
                category: `Creational`,
                name: `Singleton (Enum)`,
                jdkExample: `Runtime.getRuntime()`,
                intent: `Guarantee a single shared instance across the JVM.`,
                notes: `Joshua Bloch's enum Singleton is the safest Java implementation: immune to reflection attacks, thread-safe by classloading, and serialization-safe out of the box (unlike naive lazy or even unguarded DCL classes).`,
                codeTitle: `EnumSingleton.java`,
                code: `public enum IdGenerator {
  INSTANCE;

  private final AtomicLong seq = new AtomicLong(1000);

  public long nextId() {
    return seq.incrementAndGet();
  }
}`
              },
              {
                id: `builder`,
                category: `Creational`,
                name: `Builder`,
                jdkExample: `StringBuilder, HttpRequest.newBuilder()`,
                intent: `Construct immutable objects with many optional parameters cleanly.`,
                notes: `Eliminates telescoping constructors and invalid intermediate states (JavaBeans setters). Pairs naturally with immutable classes and Records.`,
                codeTitle: `ImmutableBuilder.java`,
                code: `public record SearchQuery(String term, int page, int size, boolean includeArchived) {
  public static Builder builder(String term) { return new Builder(term); }

  public static final class Builder {
    private final String term;
    private int page = 0;
    private int size = 25;
    private boolean includeArchived = false;

    private Builder(String term) { this.term = Objects.requireNonNull(term); }
    public Builder page(int p) { this.page = p; return this; }
    public Builder size(int s) { this.size = s; return this; }
    public Builder includeArchived(boolean b) { this.includeArchived = b; return this; }
    public SearchQuery build() { return new SearchQuery(term, page, size, includeArchived); }
  }
}`
              },
              {
                id: `factory`,
                category: `Creational`,
                name: `Factory Method / Static Factory`,
                jdkExample: `List.of(), Optional.ofNullable(), NumberFormat.getInstance()`,
                intent: `Decouple object creation from callers, enabling caching and subtype selection.`,
                notes: `Static factory methods have descriptive names, can return cached instances (Boolean.valueOf, Integer.valueOf), and can return private implementation subtypes.`,
                codeTitle: `ParserFactory.java`,
                code: `public interface ReportParser {
  Report parse(InputStream in);

  static ReportParser forFormat(String ext) {
    return switch (ext.toLowerCase(Locale.ROOT)) {
      case "csv" -> new CsvReportParser();
      case "json" -> new JsonReportParser();
      default -> throw new IllegalArgumentException("Unsupported format: " + ext);
    };
  }
}`
              },
              {
                id: `decorator`,
                category: `Structural`,
                name: `Decorator`,
                jdkExample: `BufferedInputStream(FileInputStream), Collections.unmodifiableList()`,
                intent: `Attach additional responsibilities to an object dynamically without subclassing explosion.`,
                notes: `Both wrapper and wrapped object implement the same interface, allowing arbitrary runtime layering (compression -> encryption -> buffering).`,
                codeTitle: `CachingRepositoryDecorator.java`,
                code: `public interface UserRepo { Optional<User> findById(String id); }

public final class CachingUserRepo implements UserRepo {
  private final UserRepo delegate;
  private final Map<String, User> cache = new ConcurrentHashMap<>();

  public CachingUserRepo(UserRepo delegate) { this.delegate = delegate; }

  @Override
  public Optional<User> findById(String id) {
    User hit = cache.get(id);
    if (hit != null) return Optional.of(hit);
    Optional<User> loaded = delegate.findById(id);
    loaded.ifPresent(u -> cache.put(id, u));
    return loaded;
  }
}`
              },
              {
                id: `proxy`,
                category: `Structural`,
                name: `Proxy (Dynamic)`,
                jdkExample: `java.lang.reflect.Proxy, Spring @Transactional AOP`,
                intent: `Control access to an object for cross-cutting concerns (transactions, auth, lazy init).`,
                notes: `Unlike Decorator (which adds domain-visible behavior), a Proxy controls lifecycle/access transparently. Remember Spring AOP self-invocation gotcha: calling this.method() bypasses the proxy!`,
                codeTitle: `TimingProxy.java`,
                code: `UserRepo proxied = (UserRepo) Proxy.newProxyInstance(
    UserRepo.class.getClassLoader(),
    new Class<?>[] { UserRepo.class },
    (proxy, method, args) -> {
      long start = System.nanoTime();
      try {
        return method.invoke(realRepo, args);
      } finally {
        log.debug("{} took {} ns", method.getName(), System.nanoTime() - start);
      }
    });`
              },
              {
                id: `strategy`,
                category: `Behavioral`,
                name: `Strategy (Lambda / Enum)`,
                jdkExample: `Comparator<T>, LayoutManager, Function<T, R>`,
                intent: `Swap algorithms interchangeably at runtime without conditional chains.`,
                notes: `Before Java 8, Strategy required a separate class per algorithm. Today, functional interfaces or enums with lambdas express strategies cleanly in a few lines.`,
                codeTitle: `LambdaStrategy.java`,
                code: `public enum DiscountPolicy {
  NONE(price -> price),
  SEASONAL(price -> price.multiply(new BigDecimal("0.90"))),
  VIP(price -> price.multiply(new BigDecimal("0.80")));

  private final UnaryOperator<BigDecimal> rule;
  DiscountPolicy(UnaryOperator<BigDecimal> rule) { this.rule = rule; }

  public BigDecimal apply(BigDecimal price) { return rule.apply(price); }
}`
              }
            ]
          },
          {
            id: `pat-2`,
            badge: `Comparison`,
            layout: `table`,
            question: `How do Decorator, Proxy, and Adapter differ structurally?`,
            summary: `All three wrap an object—yet their intent and interface contracts differ sharply.`,
            tableHeaders: [`Pattern`, `Input vs. Output Interface`, `Primary Intent`, `Classic Java Example`],
            tableRows: [
              [`Decorator`, `Same interface (wraps & enhances)`, `Stackable behavior additions at runtime`, `new BufferedReader(new InputStreamReader(in))`],
              [`Proxy`, `Same interface (controls access)`, `Lazy loading, security, AOP @Transactional`, `Proxy.newProxyInstance(...)`],
              [`Adapter`, `Different interface (translates A -> B)`, `Make incompatible APIs work together`, `Arrays.asList(arr), InputStreamReader (bytes -> chars)`]
            ]
          },
          {
            id: `pat-3`,
            badge: `SOLID`,
            layout: `tiles`,
            question: `How do SOLID principles translate into clean everyday Java?`,
            summary: `SOLID keeps services modular, mockable, and resilient to requirement churn.`,
            tiles: [
              {
                title: `S — Single Responsibility`,
                tag: `Cohesion`,
                body: `A class should have one reason to change. Keep PDF rendering, tax calculation, and SQL persistence in separate collaborating classes.`
              },
              {
                title: `O — Open/Closed`,
                tag: `Extensibility`,
                body: `Extend behavior via new Strategy/Plugin implementations or SPI rather than editing giant if/else blocks inside core orchestration.`
              },
              {
                title: `L — Liskov Substitution`,
                tag: `Subtyping`,
                body: `Subtypes must honor parent contracts without surprising callers (e.g., throwing UnsupportedOperationException on List.add() breaks mutable List expectations).`
              },
              {
                title: `I & D — ISP + Dependency Inversion`,
                tag: `Decoupling`,
                body: `Favor focused interfaces (Readable vs ReadWrite) and constructor-inject abstractions so high-level domain services stay independent of infrastructure details.`
              }
            ],
            callout: {
              tone: `success`,
              title: `Why Constructor Injection Beats Field (@Autowired) Injection`,
              text: `Constructor injection enables 'final' fields (immutability), fails fast on missing dependencies, prevents hidden circular dependencies, and lets you instantiate classes directly in plain JUnit tests with 'new'.`
            }
          }
        ],
        drill: {
          prompt: `In a Spring service, methodA() calls this.methodB() where methodB() is annotated with @Transactional(propagation = REQUIRES_NEW). Why does the new transaction NOT start?`,
          options: [
            `REQUIRES_NEW is ignored on public methods.`,
            `Calling this.methodB() invokes the target object directly, bypassing the Spring Dynamic Proxy that intercepts external calls.`,
            `@Transactional only works on static methods.`,
            `Java prevents calling two methods on the same class inside one request.`
          ],
          correctIndex: 1,
          rationale: `Spring implements @Transactional via Proxy pattern (JDK Dynamic Proxy or CGLIB). Only calls entering through the proxy reference trigger transaction interception; internal 'this.' self-calls bypass the proxy.`
        }
      }
    ];

    /* =========================================================================
       APPLICATION STATE & PERSISTENCE (notebookAppApi)
       ========================================================================= */
    const DEFAULT_STATE = {
      activeSectionId: `core-java`,
      practiceMode: false,
      filterMode: `all`,
      mastered: {},
      flagged: {},
      revealedInPractice: {},
      drillAnswers: {},
      selectedPatternId: `singleton`,
      customNotes: {} // keyed by sectionId -> Array<{ id, question, answer, createdAt }>
    };

    function cloneDefaultState() {
      return JSON.parse(JSON.stringify(DEFAULT_STATE));
    }

    let appState = cloneDefaultState();
    let searchQuery = ``;
    let activePatternId = `singleton`;

    function getTotalTopicCount() {
      return SECTIONS.reduce((acc, sec) => acc + sec.topics.length, 0);
    }

    async function persistState() {
      try {
        if (window.notebookAppApi && typeof window.notebookAppApi.setAppState === `function`) {
          await window.notebookAppApi.setAppState(appState);
        }
      } catch (err) {
        // Non-fatal in preview environments
      }
    }

    function setSidebarStatus(message, isError) {
      const el = document.getElementById(`sidebar-status`);
      if (!el) return;
      el.textContent = message;
      el.classList.toggle(`inline-status-msg--error`, Boolean(isError));
    }

    /* =========================================================================
       HTML ESCAPING & LIGHTWEIGHT JAVA SYNTAX HIGHLIGHTER
       ========================================================================= */
    function escapeHtml(str) {
      return String(str)
        .replace(/&/g, `&amp;`)
        .replace(/</g, `&lt;`)
        .replace(/>/g, `&gt;`)
        .replace(/"/g, `&quot;`)
        .replace(/'/g, `&#39;`);
    }

    function highlightJava(rawCode) {
      const escaped = escapeHtml(rawCode);
      const tokens = [];
      function stash(html) {
        const idx = tokens.length;
        tokens.push(html);
        return `\u0000TOK${idx}\u0000`;
      }

      // 1. Stash comments and string literals first so keywords inside them aren't colored
      let out = escaped.replace(/(\/\/[^\n]*|\/\*[\s\S]*?\*\/|&quot;(?:\\.|[^&]|&(?!quot;))*?&quot;)/g, (match) => {
        if (match.startsWith(`//`) || match.startsWith(`/*`)) {
          return stash(`<span class="tok-com">${match}</span>`);
        }
        return stash(`<span class="tok-str">${match}</span>`);
      });

      // 2. Annotations
      out = out.replace(/(@[A-Za-z_][A-Za-z0-9_]*)/g, `<span class="tok-type">$1</span>`);

      // 3. Java keywords
      const kwPattern = /\b(public|private|protected|static|final|abstract|interface|class|record|sealed|permits|non-sealed|extends|implements|return|if|else|switch|case|default|when|for|while|try|catch|finally|throw|throws|new|void|var|volatile|transient|synchronized|enum|import|package|null|true|false|instanceof|this|super)\b/g;
      out = out.replace(kwPattern, `<span class="tok-kw">$1</span>`);

      // 4. Common primitive & core types
      const typePattern = /\b(int|long|double|boolean|byte|char|String|Object|List|Map|Set|Optional|Stream|CompletableFuture|Future|BigDecimal|Currency|Thread|Runnable|Callable|AtomicInteger|AtomicLong|LongAdder|ReentrantLock|Executor|Executors|Path|Files|Objects|Comparator|Collectors|YearMonth|SQLException|IOException|Throwable|Order|User)\b/g;
      out = out.replace(typePattern, `<span class="tok-type">$1</span>`);

      // 5. Numbers
      out = out.replace(/\b(\d+(?:_\d+)*[LlFfDd]?)\b/g, `<span class="tok-num">$1</span>`);

      // 6. Restore stashed comments and strings
      out = out.replace(/\u0000TOK(\d+)\u0000/g, (_, idx) => tokens[Number(idx)]);
      return out;
    }

    /* =========================================================================
       BESPOKE CARBON-STYLED SVG SCHEMATICS (No raw hex outside :root!)
       ========================================================================= */
    function renderSchematicSvg(type) {
      if (type === `jvm-memory`) {
        return `
          <svg viewBox="0 0 820 270" role="img" aria-label="JVM Stack vs Heap Memory Schematic">
            <!-- Thread Stacks -->
            <rect x="16" y="16" width="235" height="238" fill="var(--surface-container)" stroke="var(--outline-variant)" stroke-width="1"/>
            <text x="28" y="38" fill="var(--on-surface)" font-family="var(--font-label)" font-size="11" font-weight="600">THREAD STACK (PER THREAD)</text>
            <rect x="28" y="54" width="211" height="68" fill="var(--background)" stroke="var(--primary)" stroke-width="1.5"/>
            <text x="38" y="74" fill="var(--primary)" font-family="var(--font-label)" font-size="11" font-weight="600">Frame: greet()</text>
            <text x="38" y="92" fill="var(--on-surface)" font-family="var(--font-label)" font-size="11">int n = 42 (primitive)</text>
            <text x="38" y="109" fill="var(--on-surface-variant)" font-family="var(--font-label)" font-size="11">User target -&gt; @0x4A10</text>

            <rect x="28" y="134" width="211" height="68" fill="var(--background)" stroke="var(--outline-variant)" stroke-width="1"/>
            <text x="38" y="154" fill="var(--on-surface)" font-family="var(--font-label)" font-size="11" font-weight="600">Frame: main()</text>
            <text x="38" y="172" fill="var(--on-surface)" font-family="var(--font-label)" font-size="11">int count = 42</text>
            <text x="38" y="189" fill="var(--on-surface-variant)" font-family="var(--font-label)" font-size="11">User u -&gt; @0x4A10</text>

            <text x="28" y="228" fill="var(--error)" font-family="var(--font-label)" font-size="10">LIFO · Fails: StackOverflowError</text>

            <!-- Arrow Stack -> Heap -->
            <line x1="239" y1="104" x2="305" y2="104" stroke="var(--primary)" stroke-width="2"/>
            <polygon points="305,99 315,104 305,109" fill="var(--primary)"/>
            <line x1="239" y1="184" x2="305" y2="124" stroke="var(--primary)" stroke-width="1.5" stroke-dasharray="4,3"/>

            <!-- Shared Heap -->
            <rect x="318" y="16" width="305" height="238" fill="var(--surface-container)" stroke="var(--outline-variant)" stroke-width="1"/>
            <text x="332" y="38" fill="var(--on-surface)" font-family="var(--font-label)" font-size="11" font-weight="600">SHARED HEAP (GC MANAGED)</text>

            <rect x="332" y="54" width="277" height="82" fill="var(--background)" stroke="var(--outline-variant)" stroke-width="1"/>
            <text x="344" y="74" fill="var(--data-2)" font-family="var(--font-label)" font-size="11" font-weight="600">Object @0x4A10 : User</text>
            <text x="344" y="94" fill="var(--on-surface)" font-family="var(--font-label)" font-size="11">mark word + klass ptr</text>
            <text x="344" y="114" fill="var(--on-surface-variant)" font-family="var(--font-label)" font-size="11">name ref -&gt; String Pool</text>

            <rect x="332" y="150" width="277" height="62" fill="var(--primary-container)" stroke="var(--primary)" stroke-width="1"/>
            <text x="344" y="170" fill="var(--on-primary-container)" font-family="var(--font-label)" font-size="11" font-weight="600">String Constant Pool</text>
            <text x="344" y="190" fill="var(--on-primary-container)" font-family="var(--font-label)" font-size="11">"Amina" · "java" (interned)</text>
            <text x="332" y="228" fill="var(--error)" font-family="var(--font-label)" font-size="10">Shared · Fails: OutOfMemoryError</text>

            <!-- Metaspace -->
            <rect x="642" y="16" width="162" height="238" fill="var(--surface-container)" stroke="var(--outline-variant)" stroke-width="1"/>
            <text x="654" y="38" fill="var(--on-surface)" font-family="var(--font-label)" font-size="11" font-weight="600">METASPACE</text>
            <text x="654" y="56" fill="var(--on-surface-variant)" font-family="var(--font-label)" font-size="10">(Native Memory)</text>
            <rect x="654" y="74" width="138" height="44" fill="var(--background)" stroke="var(--outline-variant)"/>
            <text x="664" y="100" fill="var(--on-surface)" font-family="var(--font-label)" font-size="11">.class Metadata</text>
            <rect x="654" y="128" width="138" height="44" fill="var(--background)" stroke="var(--outline-variant)"/>
            <text x="664" y="154" fill="var(--on-surface)" font-family="var(--font-label)" font-size="11">Method Bytecode</text>
            <rect x="654" y="182" width="138" height="44" fill="var(--background)" stroke="var(--outline-variant)"/>
            <text x="664" y="208" fill="var(--on-surface)" font-family="var(--font-label)" font-size="11">JIT Code Cache</text>
          </svg>
        `;
      }
      if (type === `throwable-tree`) {
        return `
          <svg viewBox="0 0 820 220" role="img" aria-label="Java Throwable Hierarchy Diagram">
            <rect x="320" y="14" width="180" height="36" fill="var(--on-surface)"/>
            <text x="410" y="36" text-anchor="middle" fill="var(--background)" font-family="var(--font-label)" font-size="12" font-weight="600">java.lang.Throwable</text>

            <line x1="410" y1="50" x2="410" y2="70" stroke="var(--outline)" stroke-width="1.5"/>
            <line x1="165" y1="70" x2="610" y2="70" stroke="var(--outline)" stroke-width="1.5"/>
            <line x1="165" y1="70" x2="165" y2="90" stroke="var(--outline)" stroke-width="1.5"/>
            <line x1="610" y1="70" x2="610" y2="90" stroke="var(--outline)" stroke-width="1.5"/>

            <!-- Error branch -->
            <rect x="50" y="90" width="230" height="114" fill="var(--error-container)" stroke="var(--error)" stroke-width="1.5"/>
            <text x="64" y="114" fill="var(--error)" font-family="var(--font-label)" font-size="12" font-weight="600">Error (Unchecked / Fatal)</text>
            <text x="64" y="136" fill="var(--on-surface)" font-family="var(--font-label)" font-size="11">• OutOfMemoryError</text>
            <text x="64" y="154" fill="var(--on-surface)" font-family="var(--font-label)" font-size="11">• StackOverflowError</text>
            <text x="64" y="172" fill="var(--on-surface)" font-family="var(--font-label)" font-size="11">• NoClassDefFoundError</text>
            <text x="64" y="192" fill="var(--on-surface-variant)" font-family="var(--font-label)" font-size="10">Do NOT catch in app flow</text>

            <!-- Exception branch -->
            <rect x="490" y="90" width="240" height="36" fill="var(--surface-container-high)" stroke="var(--on-surface)" stroke-width="1.5"/>
            <text x="610" y="112" text-anchor="middle" fill="var(--on-surface)" font-family="var(--font-label)" font-size="12" font-weight="600">Exception</text>

            <line x1="610" y1="126" x2="610" y2="140" stroke="var(--outline)" stroke-width="1.5"/>
            <line x1="420" y1="140" x2="710" y2="140" stroke="var(--outline)" stroke-width="1.5"/>
            <line x1="420" y1="140" x2="420" y2="152" stroke="var(--outline)" stroke-width="1.5"/>
            <line x1="710" y1="140" x2="710" y2="152" stroke="var(--outline)" stroke-width="1.5"/>

            <rect x="310" y="152" width="220" height="54" fill="var(--primary-container)" stroke="var(--primary)" stroke-width="1.5"/>
            <text x="322" y="172" fill="var(--on-primary-container)" font-family="var(--font-label)" font-size="11" font-weight="600">Checked Exceptions</text>
            <text x="322" y="190" fill="var(--on-primary-container)" font-family="var(--font-label)" font-size="10">IOException, SQLException</text>

            <rect x="550" y="152" width="250" height="54" fill="var(--surface-container)" stroke="var(--data-2)" stroke-width="1.5"/>
            <text x="562" y="172" fill="var(--data-2)" font-family="var(--font-label)" font-size="11" font-weight="600">RuntimeException (Unchecked)</text>
            <text x="562" y="190" fill="var(--on-surface)" font-family="var(--font-label)" font-size="10">NPE, IllegalArgumentException</text>
          </svg>
        `;
      }
      if (type === `hashmap-buckets`) {
        return `
          <svg viewBox="0 0 820 235" role="img" aria-label="HashMap Buckets and Java 8 Treeification Diagram">
            <!-- Key -> Hash -->
            <rect x="14" y="24" width="160" height="68" fill="var(--surface-container)" stroke="var(--outline-variant)"/>
            <text x="26" y="46" fill="var(--on-surface)" font-family="var(--font-label)" font-size="11" font-weight="600">1. key.hashCode()</text>
            <text x="26" y="65" fill="var(--primary)" font-family="var(--font-label)" font-size="11">h ^ (h &gt;&gt;&gt; 16)</text>
            <text x="26" y="82" fill="var(--on-surface-variant)" font-family="var(--font-label)" font-size="10">index = (n - 1) &amp; hash</text>

            <line x1="174" y1="58" x2="218" y2="58" stroke="var(--primary)" stroke-width="2"/>
            <polygon points="218,53 228,58 218,63" fill="var(--primary)"/>

            <!-- Bucket Array -->
            <text x="234" y="20" fill="var(--on-surface)" font-family="var(--font-label)" font-size="11" font-weight="600">Node&lt;K,V&gt;[] table (n=16)</text>
            <rect x="234" y="30" width="90" height="32" fill="var(--background)" stroke="var(--outline)"/>
            <text x="244" y="50" fill="var(--on-surface-variant)" font-family="var(--font-label)" font-size="11">[0] null</text>
            <rect x="234" y="62" width="90" height="32" fill="var(--primary-container)" stroke="var(--primary)"/>
            <text x="244" y="82" fill="var(--on-primary-container)" font-family="var(--font-label)" font-size="11" font-weight="600">[1] Node*</text>
            <rect x="234" y="94" width="90" height="32" fill="var(--background)" stroke="var(--outline)"/>
            <text x="244" y="114" fill="var(--on-surface-variant)" font-family="var(--font-label)" font-size="11">[2] null</text>
            <rect x="234" y="126" width="90" height="32" fill="var(--surface-container-high)" stroke="var(--data-2)"/>
            <text x="244" y="146" fill="var(--on-surface)" font-family="var(--font-label)" font-size="11" font-weight="600">[3] Tree*</text>

            <!-- Linked List chain -->
            <line x1="324" y1="78" x2="365" y2="78" stroke="var(--primary)" stroke-width="1.5"/>
            <rect x="366" y="62" width="110" height="32" fill="var(--surface-container)" stroke="var(--primary)"/>
            <text x="376" y="82" fill="var(--on-surface)" font-family="var(--font-label)" font-size="11">K1:V1 | next</text>
            <line x1="476" y1="78" x2="508" y2="78" stroke="var(--primary)" stroke-width="1.5"/>
            <rect x="510" y="62" width="110" height="32" fill="var(--surface-container)" stroke="var(--primary)"/>
            <text x="520" y="82" fill="var(--on-surface)" font-family="var(--font-label)" font-size="11">K2:V2 | null</text>
            <text x="634" y="82" fill="var(--on-surface-variant)" font-family="var(--font-label)" font-size="10">O(n) if &lt; 8 nodes</text>

            <!-- Red-Black Treeification -->
            <line x1="324" y1="142" x2="395" y2="142" stroke="var(--data-2)" stroke-width="1.5"/>
            <rect x="396" y="114" width="390" height="96" fill="var(--surface-container)" stroke="var(--data-2)" stroke-width="1.5"/>
            <text x="410" y="135" fill="var(--data-2)" font-family="var(--font-label)" font-size="11" font-weight="600">TreeNode (Red-Black Tree) — O(log n)</text>
            <text x="410" y="156" fill="var(--on-surface)" font-family="var(--font-label)" font-size="11">Triggered when bucket length &gt;= 8 AND table.length &gt;= 64</text>
            <text x="410" y="176" fill="var(--on-surface-variant)" font-family="var(--font-label)" font-size="11">Untreeifies back to LinkedList if resize shrinks bucket &lt;= 6</text>
            <text x="410" y="196" fill="var(--tertiary)" font-family="var(--font-label)" font-size="10">Resizes (2x) when size &gt; capacity * 0.75</text>
          </svg>
        `;
      }
      if (type === `virtual-threads`) {
        return `
          <svg viewBox="0 0 820 215" role="img" aria-label="Platform Threads vs Java 21 Virtual Threads">
            <!-- Left: Platform Threads -->
            <rect x="14" y="14" width="340" height="186" fill="var(--surface-container)" stroke="var(--outline-variant)"/>
            <text x="28" y="36" fill="var(--on-surface)" font-family="var(--font-label)" font-size="11" font-weight="600">PLATFORM THREADS (1:1 OS THREAD)</text>
            <rect x="28" y="52" width="140" height="34" fill="var(--background)" stroke="var(--outline)"/>
            <text x="38" y="73" fill="var(--on-surface)" font-family="var(--font-label)" font-size="11">JVM Thread #1</text>
            <line x1="168" y1="69" x2="206" y2="69" stroke="var(--outline)" stroke-width="1.5"/>
            <rect x="206" y="52" width="132" height="34" fill="var(--surface-container-high)" stroke="var(--outline)"/>
            <text x="216" y="73" fill="var(--on-surface)" font-family="var(--font-label)" font-size="11">OS Thread #1</text>

            <rect x="28" y="98" width="140" height="34" fill="var(--background)" stroke="var(--outline)"/>
            <text x="38" y="119" fill="var(--on-surface)" font-family="var(--font-label)" font-size="11">JVM Thread #2</text>
            <line x1="168" y1="115" x2="206" y2="115" stroke="var(--outline)" stroke-width="1.5"/>
            <rect x="206" y="98" width="132" height="34" fill="var(--error-container)" stroke="var(--error)"/>
            <text x="216" y="119" fill="var(--error)" font-family="var(--font-label)" font-size="11">BLOCKED (Idle)</text>

            <text x="28" y="160" fill="var(--on-surface-variant)" font-family="var(--font-label)" font-size="10">~1MB stack each · OS context switch cost</text>
            <text x="28" y="178" fill="var(--on-surface-variant)" font-family="var(--font-label)" font-size="10">Max practical scale: thousands</text>

            <!-- Right: Virtual Threads -->
            <rect x="378" y="14" width="428" height="186" fill="var(--surface-container)" stroke="var(--primary)" stroke-width="1.5"/>
            <text x="392" y="36" fill="var(--primary)" font-family="var(--font-label)" font-size="11" font-weight="600">VIRTUAL THREADS (JAVA 21+ M:N CARRIER SCHEDULING)</text>

            <rect x="392" y="50" width="94" height="28" fill="var(--primary-container)" stroke="var(--primary)"/>
            <text x="400" y="68" fill="var(--on-primary-container)" font-family="var(--font-label)" font-size="10" font-weight="600">VThread #1</text>
            <rect x="392" y="84" width="94" height="28" fill="var(--primary-container)" stroke="var(--primary)"/>
            <text x="400" y="102" fill="var(--on-primary-container)" font-family="var(--font-label)" font-size="10" font-weight="600">VThread #2</text>
            <rect x="392" y="118" width="94" height="28" fill="var(--background)" stroke="var(--outline-variant)" stroke-dasharray="3,2"/>
            <text x="400" y="136" fill="var(--on-surface-variant)" font-family="var(--font-label)" font-size="10">VThread #99k</text>

            <line x1="486" y1="64" x2="536" y2="82" stroke="var(--primary)" stroke-width="1.5"/>
            <line x1="486" y1="98" x2="536" y2="82" stroke="var(--primary)" stroke-width="1.5"/>

            <rect x="536" y="54" width="252" height="58" fill="var(--background)" stroke="var(--primary)"/>
            <text x="548" y="74" fill="var(--on-surface)" font-family="var(--font-label)" font-size="11" font-weight="600">ForkJoinPool Carrier OS Thread</text>
            <text x="548" y="94" fill="var(--tertiary)" font-family="var(--font-label)" font-size="10">Mounts active VThread · Unmounts on I/O</text>

            <rect x="536" y="122" width="252" height="32" fill="var(--background)" stroke="var(--outline-variant)"/>
            <text x="548" y="142" fill="var(--on-surface-variant)" font-family="var(--font-label)" font-size="10">Heap Continuation (when parked on socket)</text>

            <text x="392" y="178" fill="var(--tertiary)" font-family="var(--font-label)" font-size="10">Kilobytes on Heap · Millions of concurrent I/O tasks</text>
          </svg>
        `;
      }
      if (type === `gc-promotion`) {
        return `
          <svg viewBox="0 0 820 210" role="img" aria-label="JVM Generational Heap and Object Promotion Pipeline">
            <!-- Young Gen -->
            <rect x="14" y="16" width="510" height="176" fill="var(--surface-container)" stroke="var(--primary)" stroke-width="1.5"/>
            <text x="28" y="38" fill="var(--primary)" font-family="var(--font-label)" font-size="11" font-weight="600">YOUNG GENERATION (MINOR GC — FAST COPY)</text>

            <rect x="28" y="52" width="188" height="106" fill="var(--background)" stroke="var(--outline)"/>
            <text x="40" y="74" fill="var(--on-surface)" font-family="var(--font-label)" font-size="11" font-weight="600">Eden Space</text>
            <text x="40" y="94" fill="var(--on-surface-variant)" font-family="var(--font-label)" font-size="10">new Object() via TLAB</text>
            <text x="40" y="112" fill="var(--on-surface-variant)" font-family="var(--font-label)" font-size="10">~80–95% objects die here</text>

            <line x1="216" y1="104" x2="246" y2="104" stroke="var(--primary)" stroke-width="2"/>
            <polygon points="246,99 256,104 246,109" fill="var(--primary)"/>

            <rect x="258" y="52" width="114" height="106" fill="var(--primary-container)" stroke="var(--primary)"/>
            <text x="270" y="74" fill="var(--on-primary-container)" font-family="var(--font-label)" font-size="11" font-weight="600">Survivor S0</text>
            <text x="270" y="94" fill="var(--on-primary-container)" font-family="var(--font-label)" font-size="10">Age = 1..14</text>

            <line x1="372" y1="104" x2="394" y2="104" stroke="var(--primary)" stroke-width="1.5"/>
            <rect x="396" y="52" width="114" height="106" fill="var(--background)" stroke="var(--outline)"/>
            <text x="408" y="74" fill="var(--on-surface)" font-family="var(--font-label)" font-size="11" font-weight="600">Survivor S1</text>
            <text x="408" y="94" fill="var(--on-surface-variant)" font-family="var(--font-label)" font-size="10">Ping-pong copy</text>

            <text x="28" y="178" fill="var(--on-surface-variant)" font-family="var(--font-label)" font-size="10">Threshold: -XX:MaxTenuringThreshold=15</text>

            <!-- Arrow Young -> Old -->
            <line x1="524" y1="104" x2="564" y2="104" stroke="var(--tertiary)" stroke-width="2"/>
            <polygon points="564,99 574,104 564,109" fill="var(--tertiary)"/>
            <text x="526" y="92" fill="var(--tertiary)" font-family="var(--font-label)" font-size="10" font-weight="600">Promote</text>

            <!-- Old Gen -->
            <rect x="576" y="16" width="230" height="176" fill="var(--surface-container-high)" stroke="var(--on-surface)" stroke-width="1.5"/>
            <text x="590" y="38" fill="var(--on-surface)" font-family="var(--font-label)" font-size="11" font-weight="600">OLD / TENURED GEN</text>
            <rect x="590" y="54" width="202" height="62" fill="var(--background)" stroke="var(--outline-variant)"/>
            <text x="602" y="76" fill="var(--on-surface)" font-family="var(--font-label)" font-size="11">Long-lived caches, pools</text>
            <text x="602" y="96" fill="var(--on-surface-variant)" font-family="var(--font-label)" font-size="10">Mixed / Full GC target</text>

            <rect x="590" y="126" width="202" height="52" fill="var(--background)" stroke="var(--data-2)"/>
            <text x="602" y="146" fill="var(--data-2)" font-family="var(--font-label)" font-size="10" font-weight="600">Humongous Objects</text>
            <text x="602" y="164" fill="var(--on-surface-variant)" font-family="var(--font-label)" font-size="10">&gt;50% G1 region -&gt; direct Old</text>
          </svg>
        `;
      }
      if (type === `enterprise-arch`) {
        return `
          <svg viewBox="0 0 820 225" role="img" aria-label="Enterprise Microservice and Transactional Outbox Architecture">
            <!-- Client / Gateway -->
            <rect x="12" y="64" width="128" height="74" fill="var(--surface-container)" stroke="var(--outline)"/>
            <text x="24" y="88" fill="var(--on-surface)" font-family="var(--font-label)" font-size="11" font-weight="600">API Gateway</text>
            <text x="24" y="106" fill="var(--on-surface-variant)" font-family="var(--font-label)" font-size="10">Rate Limit + JWT</text>
            <text x="24" y="122" fill="var(--primary)" font-family="var(--font-label)" font-size="10">Trace-ID Inject</text>

            <line x1="140" y1="101" x2="174" y2="101" stroke="var(--primary)" stroke-width="2"/>
            <polygon points="174,96 184,101 174,106" fill="var(--primary)"/>

            <!-- Java Service -->
            <rect x="186" y="20" width="234" height="162" fill="var(--surface-container)" stroke="var(--primary)" stroke-width="1.5"/>
            <text x="200" y="42" fill="var(--primary)" font-family="var(--font-label)" font-size="11" font-weight="600">JAVA SERVICE (HEXAGONAL)</text>
            <rect x="200" y="54" width="206" height="36" fill="var(--background)" stroke="var(--outline-variant)"/>
            <text x="210" y="76" fill="var(--on-surface)" font-family="var(--font-label)" font-size="10">Resilience4j: Breaker + Bulkhead</text>
            <rect x="200" y="98" width="206" height="36" fill="var(--primary-container)" stroke="var(--primary)"/>
            <text x="210" y="120" fill="var(--on-primary-container)" font-family="var(--font-label)" font-size="10" font-weight="600">Domain Core + @Transactional</text>
            <text x="200" y="160" fill="var(--on-surface-variant)" font-family="var(--font-label)" font-size="10">Virtual Threads / MDC Trace Context</text>

            <!-- Cache-Aside Top -->
            <line x1="303" y1="20" x2="303" y2="8" stroke="var(--outline)" stroke-width="1"/>
            <rect x="462" y="14" width="160" height="44" fill="var(--surface-container)" stroke="var(--data-3)"/>
            <text x="474" y="34" fill="var(--data-3)" font-family="var(--font-label)" font-size="11" font-weight="600">Redis Cache-Aside</text>
            <text x="474" y="49" fill="var(--on-surface-variant)" font-family="var(--font-label)" font-size="10">TTL + Jitter · Singleflight</text>
            <line x1="420" y1="36" x2="462" y2="36" stroke="var(--data-3)" stroke-width="1.5" stroke-dasharray="4,2"/>

            <!-- DB + Outbox -->
            <line x1="420" y1="116" x2="460" y2="116" stroke="var(--primary)" stroke-width="2"/>
            <polygon points="460,111 470,116 460,121" fill="var(--primary)"/>

            <rect x="472" y="76" width="166" height="114" fill="var(--background)" stroke="var(--on-surface)" stroke-width="1.5"/>
            <text x="484" y="98" fill="var(--on-surface)" font-family="var(--font-label)" font-size="11" font-weight="600">ACID Database</text>
            <rect x="484" y="110" width="142" height="28" fill="var(--surface-container)" stroke="var(--outline-variant)"/>
            <text x="492" y="128" fill="var(--on-surface)" font-family="var(--font-label)" font-size="10">orders table</text>
            <rect x="484" y="144" width="142" height="32" fill="var(--tertiary-container)" stroke="var(--tertiary)"/>
            <text x="492" y="164" fill="var(--on-surface)" font-family="var(--font-label)" font-size="10" font-weight="600">outbox_events table</text>

            <!-- Outbox Relay -> Kafka -->
            <line x1="638" y1="160" x2="672" y2="160" stroke="var(--tertiary)" stroke-width="2"/>
            <polygon points="672,155 682,160 672,165" fill="var(--tertiary)"/>
            <rect x="684" y="122" width="124" height="76" fill="var(--surface-container)" stroke="var(--tertiary)" stroke-width="1.5"/>
            <text x="694" y="146" fill="var(--tertiary)" font-family="var(--font-label)" font-size="11" font-weight="600">Kafka Broker</text>
            <text x="694" y="164" fill="var(--on-surface)" font-family="var(--font-label)" font-size="10">CDC / Poller Relay</text>
            <text x="694" y="182" fill="var(--on-surface-variant)" font-family="var(--font-label)" font-size="10">Idempotent Consumer</text>
          </svg>
        `;
      }
      return ``;
    }

    /* =========================================================================
       TOPIC RENDERERS (Varied Structural Layouts per Topic Type)
       ========================================================================= */
    function renderTopicBodyContent(topic) {
      const parts = [];

      parts.push(`<p class="prose-measure">${topic.summary}</p>`);

      if (topic.layout === `table` && topic.tableHeaders && topic.tableRows) {
        const ths = topic.tableHeaders.map((h) => `<th>${h}</th>`).join(``);
        const trs = topic.tableRows
          .map((row) => {
            const tds = row.map((cell, idx) => `<td class="${idx === 0 ? `mono-cell` : ``}">${cell}</td>`).join(``);
            return `<tr>${tds}</tr>`;
          })
          .join(``);
        parts.push(`
          <div class="table-wrap">
            <table class="carbon-table">
              <thead><tr>${ths}</tr></thead>
              <tbody>${trs}</tbody>
            </table>
          </div>
        `);
      }

      if (topic.layout === `tiles` && topic.tiles) {
        const tilesHtml = topic.tiles
          .map((t) => `
            <div class="concept-tile">
              <div class="concept-tile-head">
                <h4>${t.title}</h4>
                <span class="mono-label">${t.tag}</span>
              </div>
              <p>${t.body}</p>
            </div>
          `)
          .join(``);
        parts.push(`<div class="concept-grid">${tilesHtml}</div>`);
      }

      if (topic.layout === `steps` && topic.steps) {
        const stepsHtml = topic.steps
          .map((s) => `
            <div class="step-row">
              <span class="step-idx">${s.num}</span>
              <div>${s.text}</div>
            </div>
          `)
          .join(``);
        parts.push(`<div class="step-list">${stepsHtml}</div>`);
      }

      if (topic.layout === `pattern-explorer` && topic.patterns) {
        const currentPat = topic.patterns.find((p) => p.id === activePatternId) || topic.patterns[0];
        const cardsHtml = topic.patterns
          .map((p) => {
            const selectedClass = p.id === currentPat.id ? `is-selected` : ``;
            return `
              <button type="button" class="pattern-card ${selectedClass}" onclick="selectPattern('${p.id}')">
                <span class="mono-label">${p.category}</span>
                <strong>${p.name}</strong>
                <span class="mono-label">${p.jdkExample}</span>
              </button>
            `;
          })
          .join(``);

        parts.push(`
          <div class="pattern-explorer">
            <span class="mono-label">Select a Pattern to Inspect Implementation</span>
            <div class="pattern-grid">${cardsHtml}</div>
            <div class="pattern-detail-box">
              <div class="section-meta-row">
                <strong>${currentPat.name} — ${currentPat.intent}</strong>
                <span class="tag">${currentPat.category}</span>
              </div>
              <p class="prose-measure">${currentPat.notes}</p>
              ${renderCodeBlock(currentPat.codeTitle, currentPat.code, `pat-${currentPat.id}`)}
            </div>
          </div>
        `);
      }

      if (topic.bullets && topic.bullets.length > 0) {
        const bulletsHtml = topic.bullets.map((b) => `<li>${b}</li>`).join(``);
        if (topic.code) {
          parts.push(`
            <div class="split-grid">
              <ul class="key-list">${bulletsHtml}</ul>
              ${renderCodeBlock(topic.codeTitle, topic.code, topic.id)}
            </div>
          `);
        } else {
          parts.push(`<ul class="key-list">${bulletsHtml}</ul>`);
        }
      } else if (topic.code) {
        parts.push(renderCodeBlock(topic.codeTitle, topic.code, topic.id));
      }

      if (topic.callout) {
        const toneClass = topic.callout.tone === `warn`
          ? `callout--warn`
          : topic.callout.tone === `success`
            ? `callout--success`
            : ``;
        parts.push(`
          <div class="callout ${toneClass}">
            <span class="callout-title">${topic.callout.title}</span>
            <p>${topic.callout.text}</p>
          </div>
        `);
      }

      if (topic.layout === `memory-reel-frame`) {
        parts.push(`
          <div class="memory-reel-frame-wrap">
            <iframe
              class="memory-reel-frame"
              src="memory-reel.html"
              title="Interactive Java generational heap memory animation"
              loading="eager">
            </iframe>
          </div>
        `);
      }

      return parts.join(``);
    }

    function renderCodeBlock(title, code, copyKey) {
      return `
        <div class="code-panel">
          <div class="code-bar">
            <span class="code-lang">${escapeHtml(title || `Example.java`)}</span>
            <button type="button" class="copy-btn" data-copy-key="${escapeHtml(copyKey)}" onclick="copyCodeSnippet(this)">Copy</button>
          </div>
          <pre class="code-pre"><code>${highlightJava(code)}</code></pre>
        </div>
      `;
    }

    /* =========================================================================
       RENDERING ENGINE
       ========================================================================= */
    function updateKpis() {
      const total = getTotalTopicCount();
      const reviewedCount = Object.values(appState.mastered).filter(Boolean).length;
      const drillPassedCount = SECTIONS.filter((sec) => {
        const chosen = appState.drillAnswers[sec.id];
        return chosen !== undefined && chosen === sec.drill.correctIndex;
      }).length;

      const kpiRev = document.getElementById(`kpi-reviewed`);
      const kpiDrills = document.getElementById(`kpi-drills`);
      const mobileSum = document.getElementById(`mobile-kpi-summary`);
      if (kpiRev) kpiRev.textContent = `${reviewedCount}/${total}`;
      if (kpiDrills) kpiDrills.textContent = `${drillPassedCount}/${SECTIONS.length}`;
      if (mobileSum) mobileSum.textContent = `${reviewedCount}/${total} Reviewed · ${drillPassedCount}/${SECTIONS.length} Drills`;

      const sideLabel = document.getElementById(`practice-label-side`);
      const mobLabel = document.getElementById(`practice-label-mobile`);
      const labelTxt = appState.practiceMode ? `On` : `Off`;
      if (sideLabel) sideLabel.textContent = labelTxt;
      if (mobLabel) mobLabel.textContent = labelTxt;
    }

    function renderSidebarNav() {
      const navEl = document.getElementById(`side-nav-list`);
      const mobSelect = document.getElementById(`mobile-section-select`);
      if (!navEl) return;

      navEl.innerHTML = SECTIONS.map((sec) => {
        const masteredInSec = sec.topics.filter((t) => appState.mastered[t.id]).length;
        const isDone = masteredInSec === sec.topics.length;
        const isActive = !searchQuery && appState.activeSectionId === sec.id;
        return `
          <button type="button" class="nav-item ${isActive ? `is-active` : ``}" onclick="selectSection('${sec.id}')">
            <span class="nav-num">${sec.num}</span>
            <span class="nav-title">${sec.title}</span>
            <span class="nav-progress ${isDone ? `nav-progress--done` : ``}">${masteredInSec}/${sec.topics.length}</span>
          </button>
        `;
      }).join(``);

      if (mobSelect) {
        mobSelect.innerHTML = SECTIONS.map((sec) => {
          const masteredInSec = sec.topics.filter((t) => appState.mastered[t.id]).length;
          const selected = appState.activeSectionId === sec.id ? `selected` : ``;
          return `<option value="${sec.id}" ${selected}>${sec.num}. ${sec.title} (${masteredInSec}/${sec.topics.length})</option>`;
        }).join(``);
      }

      // Sync filter chips
      [`all`, `review`, `mastered`].forEach((mode) => {
        const btn = document.getElementById(`filter-${mode}`);
        if (btn) btn.setAttribute(`aria-pressed`, appState.filterMode === mode ? `true` : `false`);
      });
    }

    function topicMatchesFilter(topic) {
      if (appState.filterMode === `mastered`) return Boolean(appState.mastered[topic.id]);
      if (appState.filterMode === `review`) return Boolean(appState.flagged[topic.id]) || !appState.mastered[topic.id];
      return true;
    }

    function renderSearchResults(query) {
      const q = query.trim().toLowerCase();
      const matches = [];
      SECTIONS.forEach((sec) => {
        sec.topics.forEach((topic) => {
          const haystack = [
            sec.title,
            topic.question,
            topic.summary,
            (topic.bullets || []).join(` `),
            topic.code || ``,
            (topic.tiles || []).map((t) => `${t.title} ${t.body}`).join(` `),
            (topic.tableRows || []).flat().join(` `)
          ].join(` `).toLowerCase();
          if (haystack.includes(q)) {
            matches.push({ sec, topic });
          }
        });
      });

      const resultsHtml = matches.length === 0
        ? `
          <div class="callout">
            <span class="callout-title">No Matching Topics Found</span>
            <p>No Q&amp;A entries matched "${escapeHtml(query)}". Try searching for a Java keyword, API, or pattern such as <span class="inline-code">HashMap</span>, <span class="inline-code">Virtual</span>, <span class="inline-code">Optional</span>, or <span class="inline-code">Outbox</span>.</p>
            <div><button type="button" class="btn btn--secondary btn--sm" onclick="clearSearch()">Reset Search</button></div>
          </div>
        `
        : matches.map(({ sec, topic }) => `
          <article class="search-result-card">
            <div class="section-meta-row">
              <span class="mono-label">Section ${sec.num} — ${sec.title} · ${topic.badge}</span>
              <button type="button" class="btn btn--ghost btn--sm" onclick="jumpToTopic('${sec.id}', '${topic.id}')">Open in Section →</button>
            </div>
            <h3 class="topic-question">${topic.question}</h3>
            <p class="prose-measure">${topic.summary}</p>
          </article>
        `).join(``);

      return `
        <div class="search-banner">
          <div>
            <span class="mono-label">Cross-Section Search</span>
            <strong>${matches.length} matching topic${matches.length === 1 ? `` : `s`} for "${escapeHtml(query)}"</strong>
          </div>
          <button type="button" class="btn btn--secondary btn--sm" onclick="clearSearch()">Back to Section View</button>
        </div>
        <div class="topics-flow">${resultsHtml}</div>
      `;
    }

    function renderMainWorkspace() {
      const mainEl = document.getElementById(`main-workspace`);
      if (!mainEl) return;

      if (searchQuery.trim().length > 0) {
        mainEl.innerHTML = renderSearchResults(searchQuery);
        return;
      }

      const secIdx = SECTIONS.findIndex((s) => s.id === appState.activeSectionId);
      const sec = SECTIONS[secIdx >= 0 ? secIdx : 0];
      const prevSec = secIdx > 0 ? SECTIONS[secIdx - 1] : null;
      const nextSec = secIdx < SECTIONS.length - 1 ? SECTIONS[secIdx + 1] : null;

      const filteredTopics = sec.topics.filter(topicMatchesFilter);
      const masteredCount = sec.topics.filter((t) => appState.mastered[t.id]).length;

      const schematicHtml = sec.schematic
        ? `
          <section class="schematic-card" aria-label="${sec.schematic.title}">
            <div class="schematic-head">
              <div>
                <span class="mono-label">Architecture Reference</span>
                <h2 class="schematic-title">${sec.schematic.title}</h2>
              </div>
              <span class="mono-label">${sec.schematic.subtitle}</span>
            </div>
            <div class="svg-frame">${renderSchematicSvg(sec.schematic.type)}</div>
          </section>
        `
        : ``;

      const topicsHtml = filteredTopics.length === 0
        ? `
          <div class="callout">
            <span class="callout-title">No Topics Match Current Status Filter</span>
            <p>All ${sec.topics.length} topics in <strong>${sec.title}</strong> are filtered out by "${appState.filterMode}".</p>
            <div><button type="button" class="btn btn--secondary btn--sm" onclick="setFilterMode('all')">Show All Topics</button></div>
          </div>
        `
        : filteredTopics.map((topic) => {
            const isMastered = Boolean(appState.mastered[topic.id]);
            const isFlagged = Boolean(appState.flagged[topic.id]);
            const isHiddenByPractice = appState.practiceMode && !appState.revealedInPractice[topic.id];

            return `
              <article class="topic-block" id="topic-${topic.id}">
                <div class="topic-header">
                  <div class="topic-title-group">
                    <div class="topic-kicker">
                      <span class="tag">${topic.badge}</span>
                      ${isMastered ? `<span class="tag tag--success">Mastered</span>` : ``}
                      ${isFlagged ? `<span class="tag tag--neutral">Flagged for Review</span>` : ``}
                    </div>
                    <h2 class="topic-question">${topic.question}</h2>
                  </div>
                  <div class="topic-actions">
                    <button type="button" class="status-btn ${isFlagged ? `status-btn--flagged` : ``}" onclick="toggleFlagged('${topic.id}')">
                      ${isFlagged ? `★ Review Flagged` : `☆ Flag`}
                    </button>
                    <button type="button" class="status-btn ${isMastered ? `status-btn--mastered` : ``}" onclick="toggleMastered('${topic.id}')">
                      ${isMastered ? `✓ Mastered` : `Mark Mastered`}
                    </button>
                  </div>
                </div>

                ${isHiddenByPractice ? `
                  <div class="practice-gate">
                    <span class="mono-label">Active Recall Prompt</span>
                    <p class="prose-measure">Practice explaining this concept aloud (key invariants, edge cases, and Java syntax) before checking the model answer.</p>
                    <div>
                      <button type="button" class="btn btn--primary btn--sm" onclick="revealPracticeTopic('${topic.id}')">Reveal Answer &amp; Code</button>
                    </div>
                  </div>
                ` : ``}

                <div class="answer-body" ${isHiddenByPractice ? `hidden` : ``}>
                  ${renderTopicBodyContent(topic)}
                </div>
              </article>
            `;
          }).join(``);

      // Section Interview Drill
      const chosenOption = appState.drillAnswers[sec.id];
      const hasAnswered = chosenOption !== undefined;
      const isCorrect = hasAnswered && chosenOption === sec.drill.correctIndex;
      const letters = [`A`, `B`, `C`, `D`];
      const drillHtml = `
        <section class="drill-panel" aria-label="Section Interview Drill">
          <div class="section-meta-row">
            <div>
              <span class="mono-label">Interview Check — Section ${sec.num}</span>
              <h3 class="schematic-title">Quick Scenario Drill</h3>
            </div>
            ${hasAnswered ? `<button type="button" class="btn btn--ghost btn--sm" onclick="resetSectionDrill('${sec.id}')">Try Again</button>` : ``}
          </div>
          <p class="prose-measure"><strong>${sec.drill.prompt}</strong></p>
          <div class="drill-options">
            ${sec.drill.options.map((opt, idx) => {
              let stateCls = ``;
              if (hasAnswered) {
                if (idx === sec.drill.correctIndex) stateCls = `drill-option--correct`;
                else if (idx === chosenOption) stateCls = `drill-option--wrong`;
              }
              return `
                <button type="button" class="drill-option ${stateCls}" onclick="answerDrill('${sec.id}', ${idx})">
                  <span class="drill-key">${letters[idx]}.</span>
                  <span>${opt}</span>
                </button>
              `;
            }).join(``)}
          </div>
          ${hasAnswered ? `
            <div class="drill-feedback ${isCorrect ? `` : `drill-feedback--wrong`}">
              <span class="callout-title">${isCorrect ? `Correct Answer` : `Review Needed — Option ${letters[sec.drill.correctIndex]} Is Correct`}</span>
              <p>${sec.drill.rationale}</p>
            </div>
          ` : ``}
        </section>
      `;

      // Custom Notes / Checklist Section 8 Spirit
      const secNotes = appState.customNotes[sec.id] || [];
      const notesListHtml = secNotes.length === 0
        ? `<p class="prose-measure">No personal notes added for <strong>${sec.title}</strong> yet. Capture your own follow-up questions, company-specific traps, or reminders below.</p>`
        : secNotes.map((n) => `
          <div class="note-item">
            <div class="note-item-head">
              <span class="mono-label">Personal Note · ${escapeHtml(n.createdAt)}</span>
              <button type="button" class="btn btn--ghost btn--sm" onclick="deleteNote('${sec.id}', '${n.id}')">Remove</button>
            </div>
            <strong>${escapeHtml(n.question)}</strong>
            ${n.answer ? `<p class="prose-measure">${escapeHtml(n.answer)}</p>` : ``}
          </div>
        `).join(``);

      const notesHtml = `
        <section class="notes-panel" aria-label="Custom Topics and Study Notes">
          <div>
            <span class="mono-label">Custom Topics &amp; Study Notes</span>
            <h3 class="schematic-title">Add Your Own Question or Reminder</h3>
          </div>
          ${notesListHtml}
          <div class="notes-form">
            <div class="control-group">
              <label class="field-label" for="note-question-input">Custom Question or Topic Title</label>
              <input type="text" id="note-question-input" class="carbon-input" placeholder="e.g. How does Spring handle circular dependencies?">
            </div>
            <button type="button" class="btn btn--primary" onclick="addCustomNote('${sec.id}')">Save Note</button>
          </div>
          <div class="control-group">
            <label class="field-label" for="note-answer-input">Key Answer / Takeaways (Optional)</label>
            <textarea id="note-answer-input" class="carbon-textarea" placeholder="Write key points to remember during interviews…"></textarea>
          </div>
          <div class="inline-status-msg" id="note-form-msg" aria-live="polite"></div>
        </section>
      `;

      const pagerHtml = `
        <nav class="section-pager" aria-label="Adjacent sections">
          <div>
            ${prevSec ? `<button type="button" class="btn btn--secondary" onclick="selectSection('${prevSec.id}')">← ${prevSec.num}. ${prevSec.title}</button>` : ``}
          </div>
          <div>
            ${nextSec ? `<button type="button" class="btn btn--primary" onclick="selectSection('${nextSec.id}')">${nextSec.num}. ${nextSec.title} →</button>` : ``}
          </div>
        </nav>
      `;

      mainEl.innerHTML = `
        <header class="section-hero">
          <div class="section-meta-row">
            <span class="mono-label">Section ${sec.num} / 09 · ${sec.versionTag}</span>
            <span class="mono-label">${masteredCount} of ${sec.topics.length} Topics Mastered</span>
          </div>
          <h1 class="headline">${sec.headlineHtml}</h1>
          <p class="section-lede">${sec.lede}</p>
          <div class="toolbar-row">
            <div class="tag-row">
              ${sec.tags.map((t) => `<span class="tag tag--neutral">${t}</span>`).join(``)}
            </div>
            <div class="practice-toggle-wrap">
              <button type="button" class="btn btn--ghost btn--sm" onclick="markSectionMastered('${sec.id}')">Mark All Reviewed</button>
              <button type="button" class="btn btn--secondary btn--sm" onclick="togglePracticeMode()">
                ${appState.practiceMode ? `Exit Practice Mode` : `Start Practice Recall`}
              </button>
            </div>
          </div>
        </header>

        ${schematicHtml}

        <section class="topics-flow" aria-label="Detailed Q&amp;A Topics">
          ${topicsHtml}
        </section>

        ${drillHtml}
        ${notesHtml}
        ${pagerHtml}
      `;
    }

    function renderAll() {
      updateKpis();
      renderSidebarNav();
      renderMainWorkspace();
    }

    /* =========================================================================
       HOISTED EVENT HANDLERS
       ========================================================================= */
    function selectSection(sectionId) {
      searchQuery = ``;
      const gs = document.getElementById(`global-search`);
      const ms = document.getElementById(`mobile-search`);
      const clr = document.getElementById(`clear-search-btn`);
      if (gs) gs.value = ``;
      if (ms) ms.value = ``;
      if (clr) clr.hidden = true;

      appState.activeSectionId = sectionId;
      renderAll();
      persistState();
      window.scrollTo({ top: 0, behavior: `smooth` });
    }

    function jumpToTopic(sectionId, topicId) {
      selectSection(sectionId);
      setTimeout(() => {
        const el = document.getElementById(`topic-${topicId}`);
        if (el) el.scrollIntoView({ behavior: `smooth`, block: `start` });
      }, 60);
    }

    function onSearchInput(val) {
      searchQuery = val || ``;
      const gs = document.getElementById(`global-search`);
      const ms = document.getElementById(`mobile-search`);
      const clr = document.getElementById(`clear-search-btn`);
      if (gs && gs.value !== searchQuery) gs.value = searchQuery;
      if (ms && ms.value !== searchQuery) ms.value = searchQuery;
      if (clr) clr.hidden = searchQuery.trim().length === 0;
      renderSidebarNav();
      renderMainWorkspace();
    }

    function clearSearch() {
      onSearchInput(``);
    }

    function setFilterMode(mode) {
      appState.filterMode = mode;
      renderAll();
      persistState();
    }

    function togglePracticeMode() {
      appState.practiceMode = !appState.practiceMode;
      if (appState.practiceMode) {
        appState.revealedInPractice = {};
      }
      renderAll();
      persistState();
    }

    function revealPracticeTopic(topicId) {
      appState.revealedInPractice[topicId] = true;
      renderMainWorkspace();
      persistState();
    }

    function toggleMastered(topicId) {
      appState.mastered[topicId] = !appState.mastered[topicId];
      if (appState.mastered[topicId]) {
        appState.flagged[topicId] = false;
      }
      renderAll();
      persistState();
    }

    function toggleFlagged(topicId) {
      appState.flagged[topicId] = !appState.flagged[topicId];
      renderAll();
      persistState();
    }

    function markSectionMastered(sectionId) {
      const sec = SECTIONS.find((s) => s.id === sectionId);
      if (!sec) return;
      sec.topics.forEach((t) => {
        appState.mastered[t.id] = true;
        appState.flagged[t.id] = false;
      });
      renderAll();
      persistState();
    }

    function selectPattern(patternId) {
      activePatternId = patternId;
      appState.selectedPatternId = patternId;
      renderMainWorkspace();
      persistState();
    }

    function answerDrill(sectionId, optionIdx) {
      appState.drillAnswers[sectionId] = optionIdx;
      renderAll();
      persistState();
    }

    function resetSectionDrill(sectionId) {
      delete appState.drillAnswers[sectionId];
      renderAll();
      persistState();
    }

    function addCustomNote(sectionId) {
      const qInput = document.getElementById(`note-question-input`);
      const aInput = document.getElementById(`note-answer-input`);
      const msgEl = document.getElementById(`note-form-msg`);
      if (!qInput) return;

      const question = qInput.value.trim();
      const answer = aInput ? aInput.value.trim() : ``;
      if (question.length < 3) {
        if (msgEl) {
          msgEl.textContent = `Please enter a question or topic title (at least 3 characters).`;
          msgEl.classList.add(`inline-status-msg--error`);
        }
        return;
      }

      if (!appState.customNotes[sectionId]) appState.customNotes[sectionId] = [];
      appState.customNotes[sectionId].unshift({
        id: `note-${Date.now()}`,
        question,
        answer,
        createdAt: new Date().toLocaleDateString(`en-US`, { month: `short`, day: `numeric`, year: `numeric` })
      });

      renderMainWorkspace();
      persistState();
      const refreshedMsg = document.getElementById(`note-form-msg`);
      if (refreshedMsg) {
        refreshedMsg.textContent = `Saved to ${sectionId} study notes.`;
        refreshedMsg.classList.remove(`inline-status-msg--error`);
      }
    }

    function deleteNote(sectionId, noteId) {
      const list = appState.customNotes[sectionId];
      if (!list) return;
      appState.customNotes[sectionId] = list.filter((n) => n.id !== noteId);
      renderMainWorkspace();
      persistState();
    }

    function copyCodeSnippet(btn) {
      const panel = btn.closest(`.code-panel`);
      if (!panel) return;
      const codeEl = panel.querySelector(`pre code`);
      if (!codeEl) return;
      const text = codeEl.textContent || ``;
      function markCopied() {
        btn.textContent = `Copied`;
        setTimeout(() => { btn.textContent = `Copy`; }, 1400);
      }
      function fallbackCopy() {
        try {
          const ta = document.createElement(`textarea`);
          ta.value = text;
          ta.setAttribute(`readonly`, ``);
          ta.style.position = `fixed`;
          ta.style.opacity = `0`;
          document.body.appendChild(ta);
          ta.select();
          const ok = document.execCommand(`copy`);
          document.body.removeChild(ta);
          if (ok) { markCopied(); return; }
        } catch (err) { /* ignore */ }
        btn.textContent = `Select text`;
      }
      if (navigator.clipboard && typeof navigator.clipboard.writeText === `function`) {
        navigator.clipboard.writeText(text).then(markCopied).catch(fallbackCopy);
      } else {
        fallbackCopy();
      }
    }

    function exportStudySheet() {
      const lines = [
        `JAVA REFRESHER & INTERVIEW STUDY SUMMARY`,
        `Generated: ${new Date().toISOString().slice(0, 10)}`,
        `==================================================`,
        ``
      ];
      SECTIONS.forEach((sec) => {
        const masteredInSec = sec.topics.filter((t) => appState.mastered[t.id]).length;
        lines.push(`[${sec.num}] ${sec.title} (${masteredInSec}/${sec.topics.length} mastered)`);
        sec.topics.forEach((t) => {
          const mark = appState.mastered[t.id] ? `[x]` : appState.flagged[t.id] ? `[!]` : `[ ]`;
          lines.push(`  ${mark} ${t.question}`);
        });
        const notes = appState.customNotes[sec.id] || [];
        if (notes.length > 0) {
          lines.push(`  Personal Notes:`);
          notes.forEach((n) => {
            lines.push(`    - ${n.question}${n.answer ? `: ${n.answer}` : ``}`);
          });
        }
        lines.push(``);
      });

      const content = lines.join(`\n`);
      if (window.notebookAppApi && typeof window.notebookAppApi.triggerFileDownload === `function`) {
        window.notebookAppApi.triggerFileDownload({
          content,
          contentType: `text/plain`,
          encoding: `UTF-8`,
          filename: `java-refresher-study-notes.txt`
        });
        setSidebarStatus(`Exported java-refresher-study-notes.txt`, false);
      } else {
        setSidebarStatus(`Export unavailable outside host runtime.`, true);
      }
    }

    function handleResetProgress(btn) {
      if (btn.dataset.armed !== `true`) {
        btn.dataset.armed = `true`;
        btn.textContent = `Click again to confirm reset`;
        setSidebarStatus(`Armed: click once more to clear mastery & notes.`, true);
        setTimeout(() => {
          if (btn.dataset.armed === `true`) {
            btn.dataset.armed = `false`;
            btn.textContent = `Reset All Progress`;
            setSidebarStatus(``, false);
          }
        }, 4000);
        return;
      }

      btn.dataset.armed = `false`;
      btn.textContent = `Reset All Progress`;
      appState = cloneDefaultState();
      activePatternId = `singleton`;
      searchQuery = ``;
      renderAll();
      persistState();
      setSidebarStatus(`All study progress reset.`, false);
    }

    /* =========================================================================
       INITIALIZATION
       ========================================================================= */
    async function initApp() {
      try {
        if (window.notebookAppApi && typeof window.notebookAppApi.getAppState === `function`) {
          const saved = await window.notebookAppApi.getAppState();
          if (saved && typeof saved === `object`) {
            appState = {
              ...cloneDefaultState(),
              ...saved,
              mastered: saved.mastered || {},
              flagged: saved.flagged || {},
              revealedInPractice: saved.revealedInPractice || {},
              drillAnswers: saved.drillAnswers || {},
              customNotes: saved.customNotes || {}
            };
            if (appState.selectedPatternId) {
              activePatternId = appState.selectedPatternId;
                       }
          }
        }
      } catch (err) {
        // Fallback to clean default state
      }

      renderAll();

      if (window.notebookAppApi && typeof window.notebookAppApi.notifyAppReady === `function`) {
        window.notebookAppApi.notifyAppReady();
      }
    }

    document.addEventListener(`DOMContentLoaded`, initApp);
