require('./tracing');

const express = require("express");
require('dotenv').config();
const axios = require('axios');

const app = express();

const PORT = process.env.PORT;
const ORDER_SERVICE_URL = process.env.ORDER_SERVICE_URL;


app.get('/health', (req, res) => {
    res.status(200).send('OK');
});

app.get('/checkout', async (req, res) => {
    try {
        console.log(`[Gateway] Initiating checkout...`);

        const response = await axios.post(`${ORDER_SERVICE_URL}/orders`);

        res.status(200).json({
            message: "Checkout transaction completed!",
            order: response.data
        });
    } catch (error) {
        console.error(`[Gateway] Checkout failed: ${error.message}`);
        res.status(500).json({
            message: "Checkout failed",
            error: error.message
        });
    }
});


app.listen(PORT, () => {
    console.log(`Gateway Service is running on : http://localhost:${PORT}`);
});