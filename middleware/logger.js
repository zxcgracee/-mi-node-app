const fs = require('fs');
const path = require('path');

const logFile = path.join(__dirname, '..', 'logs', 'api.log');

module.exports = async (ctx, next) => {
    const start = Date.now();

    await next();

    const line = `${new Date().toISOString()} ${ctx.method} ${ctx.url} ${ctx.status} ${Date.now() - start}ms\n`;

    fs.appendFileSync(logFile, line);
    console.log(line.trim());
};
