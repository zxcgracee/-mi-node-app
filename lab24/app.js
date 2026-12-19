require('dotenv').config();
const Koa = require('koa');
const bodyParser = require('koa-bodyparser');
const { connectDb } = require('./db');
const { errorMw, dbMw, loggerMw, rateLimitMw } = require('./middleware/common');
const router = require('./routes/users');

(async () => {
  await connectDb();
  const app = new Koa();
  app.use(errorMw);
  app.use(loggerMw);
  app.use(rateLimitMw);
  app.use(dbMw);
  app.use(bodyParser({ jsonLimit: '1mb' }));
  app.use(router.routes()).use(router.allowedMethods());
  const port = Number(process.env.PORT) || 3000;
  app.listen(port, () => {
    console.log('[INFO] Koa-сервер на порту ' + port);
    console.log('[INFO] Swagger: http://localhost:' + port + '/api-docs');
    console.log('[INFO] Metrics: http://localhost:' + port + '/metrics');
    console.log('[INFO] Health:  http://localhost:' + port + '/health');
    console.log('[INFO] Группа: 401 | Студент: Рогацевич Вячеслав');
  });
})();

