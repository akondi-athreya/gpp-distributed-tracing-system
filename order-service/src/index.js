require('./tracing');

const express = require("express");
const axios = require('axios');
const api = require('@opentelemetry/api');
require('dotenv').config();

const app = express();

const PORT = process.env.PORT;

const INVENTORY_SERVICE_URL = process.env.INVENTORY_SERVICE_URL;


app.get('/health', (req, res) => {
    res.status(200).send('OK');
});

app.post('/orders', async (req, res) => {
    console.log(`[Order Service] Creating order...`);

    const tracer = api.trace.getTracer('order-service-tracer');

    const dbSpan = tracer.startSpan('db.query');

    dbSpan.setAttribute('db.statement', 'SELECT * FROM inventory WHERE id = 42;');

    const dbLatency = Math.floor(Math.random() * 41) + 10;
    await new Promise(resolve => setTimeout(resolve, dbLatency));

    dbSpan.end();

    try {
        const response = await axios.post(`${INVENTORY_SERVICE_URL}/inventory/check`);

        res.status(201).json({
            orderId: Math.floor(Math.random() * 90000) + 10000,
            dbLatency: dbLatency,
            inventory: response.data
        });
    } catch (error) {
        const status = error.response?.status || 500;
        res.status(status).json({
            message: "Failed to verify inventory",
            error: error.response?.data || error.message
        });
    }
});

app.listen(PORT, () => {
    console.log(`Order Service is running on : http://localhost:${PORT}`);
});