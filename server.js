const Koa = require('koa');
const Router = require('@koa/router');
const bodyParser = require('koa-bodyparser');
const { WebSocketServer } = require('ws');

const { connectDB, closeDB } = require('./config/database');
const studentRoutes = require('./routes/studentRoutes');
const errorHandler = require('./middleware/errorHandler');
const metricsMiddleware = require('./middleware/metrics');
const logger = require('./middleware/logger');
const { metrics } = require('./middleware/metrics');
const { startStudentStream } = require('./streams/studentStream');

const app = new Koa();
const router = new Router();

app.use(errorHandler);
app.use(metricsMiddleware);
app.use(bodyParser());

router.get('/api/metrics', ctx => {
    ctx.body = {
        requests: metrics.requests,
        errors: metrics.errors,
        averageDurationMs: metrics.requests
            ? Number((metrics.totalTime / metrics.requests).toFixed(2))
            : 0
    };
});

app.use(logger);
app.use(router.routes());
app.use(router.allowedMethods());
app.use(studentRoutes.routes());
app.use(studentRoutes.allowedMethods());

async function startServer() {
    try {
        await connectDB();

        const server = app.listen(process.env.PORT || 3000, () => {
            console.log('[INFO] Сервер запущен на порту 3000');
        });

        const wss = new WebSocketServer({ server });

        wss.on('connection', socket => {
            console.log('[WS] Клиент подключился');

            socket.on('close', () => {
                console.log('[WS] Клиент отключился');
            });
        });

        const changeStream = startStudentStream(wss);

        async function shutdown() {
            console.log('[INFO] Завершение работы сервера');

            await changeStream.close();
            wss.close();

            server.close(async () => {
                await closeDB();
                process.exit(0);
            });
        }

        process.on('SIGINT', shutdown);
        process.on('SIGTERM', shutdown);
    } catch (error) {
        console.error('[ERROR] Не удалось запустить сервер:', error);
        await closeDB();
        process.exit(1);
    }
}

startServer();
