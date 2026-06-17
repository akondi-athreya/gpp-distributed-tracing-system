# Benchmark Results

This report presents the comparative benchmark analysis of two popular open-source distributed tracing backends, **Jaeger** and **Zipkin**, using **OpenTelemetry (OTel)** for auto and manual instrumentation.

The benchmark was performed on a 3-tier Node.js microservice architecture (`gateway` -> `order-service` -> `inventory-service`) running inside Docker Compose.

---

## Performance and Usability Comparison

| Metric | Jaeger | Zipkin | Notes |
| :--- | :--- | :--- | :--- |
| **Traces visible (out of 100)** | 100 / 100 | 100 / 100 | Both backends are 100% reliable for trace ingestion. |
| **App Avg latency overhead (ms)** | +0.99 ms (33.95 ms) | +0.13 ms (33.09 ms) | Baseline (No Tracing): 32.96 ms avg. Zipkin has negligible latency impact. |
| **App throughput overhead (%)** | 2.80% (295.36 req/s) | 0.57% (302.12 req/s) | Baseline: 303.86 req/s. Zipkin's lightweight protocol exhibits lower overhead. |
| **Search latency: slow traces** | <100 ms | <50 ms | Zipkin's query interface is extremely simple and fast. |
| **Search latency: error traces** | <100 ms | <50 ms | Both allow fast lookup using `error=true` (Jaeger) or `error` (Zipkin) tags. |
| **Service dependency graph** | Yes | No | Key feature difference; Jaeger provides built-in service maps natively. |
| **Tail-based sampling support** | Yes | No | Jaeger supports this natively via remote sampling strategy config files. |
| **Idle RAM (MB)** | ~12 MB | ~260 MB | Jaeger (written in Go) has a vastly smaller memory footprint than Zipkin (Java/JVM). |
| **Load RAM (MB)** | ~102 MB | ~260 MB | Jaeger memory scales with trace storage load, while Zipkin immediately allocates JVM heap. |
| **UI clicks to diagnosis** | 3 clicks | 2 clicks | Zipkin has a slightly simpler, more streamlined interface. |

---

## Key Findings & Conclusion

### 1. Performance and Resource Footprint
* **Jaeger** is implemented in **Go**, which results in a remarkably low memory footprint at idle (~12 MB). Under high traffic, its memory scales as spans are queued and processed.
* **Zipkin** is written in **Java** and runs on the JVM. As a result, it consumes a minimum of ~260 MB immediately upon startup (JVM heap overhead) regardless of load, but remains relatively constant under stress.
* **Overhead**: Both backends introduce very minimal overhead (<3% throughput loss). However, **Zipkin** performs slightly better with almost zero latency overhead (+0.13ms) and negligible throughput degradation (0.57%).

### 2. Feature Set and Usability
* **Service Map**: Jaeger provides a built-in dependency graph to visualize relationships and traffic flows between microservices. Zipkin does not support this natively out-of-the-box (requires external dependencies/jobs).
* **Sampling Capabilities**: Jaeger is highly extensible, offering remote sampling configuration (head-based remote sampling and adaptive strategies), which helps control trace volume directly from the collector backend.

### Recommendation
* **Choose Jaeger** if you need comprehensive visualization tools (e.g., service dependency map, advanced search filters), have memory constraints at idle, or require centralized remote sampling configurations to manage high trace volumes in production.
* **Choose Zipkin** if you are looking for a highly lightweight, low-latency, simple tracing collector with minimum CPU overhead, and you do not require a built-in service dependency visualizer.
