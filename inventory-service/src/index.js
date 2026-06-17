require('./tracing');

const express = require("express");
require('dotenv').config();

const app = express();

const PORT = process.env.PORT;

app.get('/health', (req, res) => {
    res.status(200).send('OK');
});


app.listen(PORT, () => {
    console.log(`Invetory Service is running on : http://localhost:${PORT}`);
});