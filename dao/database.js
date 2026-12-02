require('dotenv').config();

const mysql = require('mysql2/promise');
const fs = require('fs');
const path = require('path');

const logDir = path.join(__dirname, '..', 'logs');
const logFile = path.join(logDir, 'database.log');

if (!fs.existsSync(logDir)) {
    fs.mkdirSync(logDir, { recursive: true });
}

const pool = mysql.createPool({
    host: process.env.DB_HOST,
    port: Number(process.env.DB_PORT),
    user: process.env.DB_USER,
    password: process.env.DB_PASSWORD,
    database: process.env.DB_NAME,
    waitForConnections: true,
    connectionLimit: 10,
    queueLimit: 0
});

pool.metrics = {
    queries: 0,
    errors: 0,
    totalTime: 0
};

function log(message) {
    const line = `[${new Date().toISOString()}] ${message}\n`;
    fs.appendFileSync(logFile, line, 'utf8');
}

for (const method of ['execute', 'query']) {
    const original = pool[method].bind(pool);

    pool[method] = async (...args) => {
        const started = Date.now();
        const sql = typeof args[0] === 'string'
            ? args[0].replace(/\s+/g, ' ').trim()
            : 'SQL query';

        try {
            const result = await original(...args);
            const duration = Date.now() - started;

            pool.metrics.queries++;
            pool.metrics.totalTime += duration;

            log(`${method.toUpperCase()} OK (${duration} ms): ${sql}`);

            return result;
        } catch (error) {
            const duration = Date.now() - started;

            pool.metrics.queries++;
            pool.metrics.errors++;
            pool.metrics.totalTime += duration;

            log(`${method.toUpperCase()} ERROR (${duration} ms): ${error.code || error.message}`);

            throw error;
        }
    };
}

module.exports = pool;
