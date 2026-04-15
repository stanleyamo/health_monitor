require('dotenv').config();
const express = require('express');
const { checkService } = require('./src/monitor');

const app = express();
const PORT = process.env.PORT || 3000;
const CHECK_INTERVAL_MS = 30000;

const targets = [
    {
        name: process.env.TARGET_NAME_1 || 'Primary Service',
        url: process.env.TARGET_1
    },
    {
        name: process.env.TARGET_NAME_2 || 'Secondary Service',
        url: process.env.TARGET_2
    },
    {
        name: process.env.TARGET_NAME_3 || 'Auxiliary Service',
        url: process.env.TARGET_3
    }
];

let cachedHealthData = {
    status: 'Initializing',
    timestamp: new Date().toISOString(),
    metrics: []
};

const runHealthChecks = async () => {
    try {
        const results = await Promise.all(
            targets.map(t => checkService(t.name, t.url))
        );
        const overallStatus = results.every(r => r.status === 'UP') ? 'Healthy' : 'Degraded';

        cachedHealthData = {
            status: overallStatus,
            timestamp: new Date().toISOString(),
            metrics: results
        };

        console.log(`[${cachedHealthData.timestamp}] Health checks updated. Overall Status: ${overallStatus}`);
    } catch (error) {
        console.error('Error during background health checks:', error);
    }
};

setInterval(runHealthChecks, CHECK_INTERVAL_MS);
runHealthChecks();

app.get('/health', (req, res) => {
    let httpCode = 200;
    if (cachedHealthData.status === 'Degraded') {
        httpCode = 503;
    } else if (cachedHealthData.status === 'Initializing') {
        httpCode = 503;
    }

    res.status(httpCode).json(cachedHealthData);
});

const server = app.listen(PORT, () => {
    console.log(`Monitor is running on http://localhost:${PORT}`);
    console.log(`Background checks will run every ${CHECK_INTERVAL_MS / 1000} seconds.`);
});

const gracefulShutdown = () => {
    console.log('\n[SYSTEM] SIGTERM received. Initiating graceful shutdown sequence...');
    server.close(() => {
        console.log('[SYSTEM] All connections closed. Exiting.');
        process.exit(0);
    });

    setTimeout(() => {
        console.error('[SYSTEM] Could not close connections in time, forcefully shutting down');
        process.exit(1);
    }, 10000);
};

process.on('SIGTERM', gracefulShutdown);
process.on('SIGINT', gracefulShutdown);