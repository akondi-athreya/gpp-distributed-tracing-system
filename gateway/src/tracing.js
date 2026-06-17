const { NodeSDK } = require('@opentelemetry/sdk-node');
const { OTLPTraceExporter } = require('@opentelemetry/exporter-trace-otlp-http');
const { getNodeAutoInstrumentations } = require('@opentelemetry/auto-instrumentations-node');
const { resourceFromAttributes } = require('@opentelemetry/resources');
const { SemanticResourceAttributes } = require('@opentelemetry/semantic-conventions');
const { TraceIdRatioBasedSampler, ParentBasedSampler } = require('@opentelemetry/sdk-trace-base');

if (process.env.OTEL_SDK_DISABLED === 'true') {
    console.log('OpenTelemetry SDK is disabled');
    module.exports = {};
    return;
}

const samplingRate = parseFloat(process.env.OTEL_TRACE_SAMPLING_RATE || '1.0');

const sampler = new ParentBasedSampler({
    root: new TraceIdRatioBasedSampler(samplingRate),
});

const traceExporter = new OTLPTraceExporter({
    url: process.env.OTEL_EXPORTER_OTLP_ENDPOINT,
});

const sdk = new NodeSDK({
    resource: resourceFromAttributes({
        [SemanticResourceAttributes.SERVICE_NAME]: process.env.SERVICE_NAME,
    }),
    traceExporter: traceExporter,
    sampler: sampler,
    instrumentations: [getNodeAutoInstrumentations()],
});

sdk.start();
console.log(`OpenTelemetry tracing started for service: ${process.env.SERVICE_NAME}`);

process.on('SIGTERM', () => {
    sdk.shutdown()
        .then(() => console.log('Tracing SDK shut down successfully'))
        .catch((error) => console.error("Error shutting down tracing SDK", error))
        .finally(() => process.exit(0));
});

module.exports = sdk;