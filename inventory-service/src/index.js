require('./tracing');

const express = require("express");
const api = require("@opentelemetry/api");
const { SpanStatusCode } = require('@opentelemetry/api')
require('dotenv').config();

const app = express();

const PORT = process.env.PORT;

app.get('/health', (req, res) => {
    res.status(200).send('OK');
});

app.post('/inventory/check', (req, res) => {
    console.log(`[Inventory Service] Checking inventory...`);

    const currentSpan = api.trace.getActiveSpan();

    if (Math.random() < 0.05) {
        const error = new Error('Inventory check failed: item out of stock');

        console.error(`[Inventory Service] Error: ${error.message}`);

        if (currentSpan) {
            currentSpan.setStatus({
                code: SpanStatusCode.ERROR,
                message: error.message
            });
            currentSpan.recordException(error);
        }

        return res.status(500).send(error.message);
    }

    res.status(200).json({
        status: "In Stock",
        count: Math.floor(Math.random() * 100) + 1
    });
});


app.listen(PORT, () => {
    console.log(`Invetory Service is running on : http://localhost:${PORT}`);
});