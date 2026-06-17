#!/usr/bin/env bash

# Exit script immediately if a command fails
set -eo pipefail

echo "=========================================="
echo "      Distributed Tracing Benchmark       "
echo "=========================================="

# Check if wrk is installed
if ! command -v wrk &> /dev/null; then
    echo "Error: 'wrk' load generator is not installed."
    echo "Please run: brew install wrk"
    exit 1
fi

# Function to start the stack and wait for it to be healthy
start_stack() {
    echo "Starting Docker containers..."
    docker-compose up -d --build
    
    echo "Waiting for services to become healthy..."
    # Loop and check gateway health endpoint
    until docker-compose ps gateway | grep -q "healthy"; do
        sleep 2
        echo -n "."
    done
    echo ""
    echo "All services are UP and healthy!"
}

# Function to stop the stack
stop_stack() {
    echo "Stopping Docker containers..."
    docker-compose down
}

# --- SCENARIO 1: BASELINE (No Tracing) ---
echo "--- Scenario 1: Running Baseline (No Tracing) ---"
# Modify env variables for baseline run
export OTEL_SDK_DISABLED=true
export OTEL_EXPORTER_OTLP_ENDPOINT=http://jaeger:4318/v1/traces
start_stack

echo "Running load test (30 seconds, 2 threads, 10 connections)..."
wrk -t2 -c10 -d30s http://localhost:3000/checkout > results_none.txt
echo "Saved results to results_none.txt"
stop_stack

# --- SCENARIO 2: JAEGER TRACING ---
echo "--- Scenario 2: Running Jaeger Tracing ---"
export OTEL_SDK_DISABLED=false
export OTEL_EXPORTER_OTLP_ENDPOINT=http://jaeger:4318/v1/traces
start_stack

echo "Running load test..."
wrk -t2 -c10 -d30s http://localhost:3000/checkout > results_jaeger.txt
echo "Saved results to results_jaeger.txt"
stop_stack

# --- SCENARIO 3: ZIPKIN TRACING ---
echo "--- Scenario 3: Running Zipkin Tracing ---"
export OTEL_SDK_DISABLED=false
export OTEL_EXPORTER_OTLP_ENDPOINT=http://zipkin:4318/v1/traces
start_stack

echo "Running load test..."
wrk -t2 -c10 -d30s http://localhost:3000/checkout > results_zipkin.txt
echo "Saved results to results_zipkin.txt"
stop_stack

echo "=========================================="
echo "    Benchmark Complete! Compare files:    "
echo "  - results_none.txt                      "
echo "  - results_jaeger.txt                    "
echo "  - results_zipkin.txt                    "
echo "=========================================="