# Distributed Tracing & Observability Benchmarking System

[![Node.js](https://img.shields.io/badge/Node.js-22.x-green.svg?logo=node.js)](https://nodejs.org/)
[![Docker Compose](https://img.shields.io/badge/Docker%20Compose-v2.x-blue.svg?logo=docker)](https://docs.docker.com/compose/)
[![OpenTelemetry](https://img.shields.io/badge/OpenTelemetry-SDK-orange.svg?logo=opentelemetry)](https://opentelemetry.io/)
[![Jaeger](https://img.shields.io/badge/Jaeger-Observability-blue.svg?logo=jaeger)](https://www.jaegertracing.io/)
[![Zipkin](https://img.shields.io/badge/Zipkin-Lightweight%20Tracing-orange.svg?logo=zipkin)](https://zipkin.io/)

A production-grade, 3-tier microservices sandbox built to demonstrate, analyze, and benchmark distributed tracing using the **OpenTelemetry (OTel)** standard. The system provides a comparison between two major distributed tracing backends—**Jaeger** and **Zipkin**—evaluating ingestion completeness, UI/UX diagnostics, and resource overhead under heavy synthetic load.

---

## 🏗️ Architecture Overview

The system simulates an e-commerce checkout transaction using three cooperative Node.js microservices orchestrated via Docker Compose:

```mermaid
graph TD
    Client[Client Request] -->|GET /checkout| Gateway(Gateway Service:3000)
    Gateway -->|POST /orders| Order(Order Service:3001)
    subgraph Order Service Spans
        Order -->|Manual Span| DB[(db.query span 10-50ms)]
    end
    Order -->|POST /inventory/check| Inventory(Inventory Service:3002)
    subgraph Inventory Service Spans
        Inventory -->|Error Span| Failures{5% failure simulation}
    end
    
    Gateway -.->|OTLP/HTTP| Jaeger(Jaeger Collector :4318)
    Order -.->|OTLP/HTTP| Jaeger
    Inventory -.->|OTLP/HTTP| Jaeger
```

1. **Gateway Service (`gateway`)**: The public entry point. Accepts request at `/checkout` on port `3000`, initiates the parent trace span, and propagates context to downstream services.
2. **Order Service (`order-service`)**: Simulates order creation. Creates a manually instrumented span (`db.query`) with query statement attributes (`db.statement`), simulates random latency (10ms to 50ms), and calls the inventory check.
3. **Inventory Service (`inventory-service`)**: Checks stock levels. Simulates a 5% random failure rate (500 Internal Server Error) to demonstrate error boundary capturing on tracing spans.

---

## ⚡ Core Features

- **Standardized Context Propagation**: Implements W3C Trace Context standards so that requests spanning multiple microservices are correlated under a single, unified `traceID`.
- **Hybrid Instrumentation**: Employs auto-instrumentation (Express, HTTP, Router modules) combined with manual span generation (`db.query`) and runtime exception recording.
- **Dynamic Backend Switching**: Allows toggling between Jaeger and Zipkin tracing destinations with a single environment variable change, requiring zero code modifications.
- **Remote Adaptive Sampling**: Integrates a centralized Jaeger sampling strategy (`config/jaeger-sampling.json`) to define different head-based sampling probabilities by service.
- **Graceful Shutdown**: Listens to termination signals (`SIGTERM`) to flush buffered spans before exiting, ensuring zero tracing telemetry loss.

---

## 🚀 Quick Start Guide

### Prerequisites
Make sure you have Docker and Docker Compose installed:
- [Docker Desktop](https://www.docker.com/products/docker-desktop/)

### 1. Configure the Environment
Duplicate the environment variable template:
```bash
cp .env.example .env
```

The [.env](.env) file exposes these configurable parameters:
```ini
GATEWAY_PORT=3000
ORDER_SERVICE_PORT=3001
INVENTORY_SERVICE_PORT=3002

OTEL_SDK_DISABLED=false
OTEL_TRACE_SAMPLING_RATE=1.0  # Sample 100% of requests
OTEL_EXPORTER_OTLP_ENDPOINT=http://jaeger:4318/v1/traces  # Jaeger default
```

### 2. Launch the Stack
Spin up the microservices and collectors in detached mode:
```bash
docker compose up -d --build
```

### 3. Trigger Test Traffic
Send test requests to the gateway checkout endpoint:
```bash
curl http://localhost:3000/checkout
```

---

## 📊 Observability UIs

Depending on your configured `OTEL_EXPORTER_OTLP_ENDPOINT`, traces will stream to one of the following:

- **Jaeger UI**: Open http://localhost:16686 in your browser.
  - Search for service name `gateway` to view nested execution paths, database query attributes (`db.statement`), and detailed diagnostics.
- **Zipkin UI**: Open http://localhost:9411 in your browser.
  - Find traces representing the gateway-to-inventory execution flow.

> [!TIP]
> To switch the active backend to Zipkin, change `OTEL_EXPORTER_OTLP_ENDPOINT` in [.env](.env) to `http://zipkin:4318/v1/traces`, then run `docker compose up -d` to load the changes.

---

## 📈 Performance Benchmarking

The system contains an automated benchmarking script [run-benchmarks.sh](run-benchmarks.sh) that measures tracing overhead by testing three scenarios under load using `wrk`:
1. **No Tracing (Baseline)**: Tracing SDK completely disabled.
2. **Jaeger Tracing**: Telemetry exported to the Jaeger collector.
3. **Zipkin Tracing**: Telemetry exported to the Zipkin collector.

### Run Benchmarks
Ensure the `wrk` load generator is installed on your host system, then execute:
```bash
./run-benchmarks.sh
```

The script will run each load scenario for 30 seconds, write raw results to `results_*.txt` files, and clean up the containers afterward.

---

## 🔬 Benchmark Summary

Detailed benchmarking metrics are stored in [BENCHMARK_RESULTS.md](BENCHMARK_RESULTS.md). Below is a summary of the tracing system's footprint:

| Metric | Jaeger | Zipkin | Notes |
| :--- | :--- | :--- | :--- |
| **Ingestion Success** | 100% (100/100) | 100% (100/100) | Both backends are highly reliable. |
| **Latency Overhead** | +0.99 ms | +0.13 ms | Baseline response: ~32.96 ms |
| **Throughput Impact** | -2.80% | -0.57% | Baseline capacity: ~303.86 req/s |
| **Idle Memory Footprint**| ~12 MB | ~260 MB | Go-based Jaeger vs. Java-based Zipkin JVM heap. |
| **Built-in Service Map** | Yes | No | Jaeger provides topological dependency maps natively. |

---

## 📂 Project Structure

```
├── config/
│   └── jaeger-sampling.json     # Remote sampling strategy rules
├── gateway/
│   ├── src/
│   │   ├── index.js             # Gateway entry point and API route
│   │   └── tracing.js           # OpenTelemetry SDK initialization
│   └── Dockerfile
├── order-service/
│   ├── src/
│   │   ├── index.js             # Handles order processing & manual spans
│   │   └── tracing.js
│   └── Dockerfile
├── inventory-service/
│   ├── src/
│   │   ├── index.js             # Simulates 5% failures and error spans
│   │   └── tracing.js
│   └── Dockerfile
├── docker-compose.yml           # Multi-container orchestration config
├── run-benchmarks.sh            # Load-testing benchmarking pipeline
├── BENCHMARK_RESULTS.md         # Full benchmarking analysis and notes
└── README.md                    # Project documentation
```

---

## 🛠️ Code Reference

For SDK setup and manual span creation, refer to:
* **OTel Registration**: Initiated at the absolute first line of all entry points via `require('./tracing')`.
* **Manual Span API**: Uses the `@opentelemetry/api` package to manually trace custom database latency:
  ```javascript
  const tracer = api.trace.getTracer('order-service-tracer');
  const dbSpan = tracer.startSpan('db.query');
  dbSpan.setAttribute('db.statement', 'SELECT * FROM inventory WHERE id = 42;');
  // DB Work Simulation ...
  dbSpan.end();
  ```
