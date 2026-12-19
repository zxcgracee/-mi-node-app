const Joi = require('joi');
const { getDb, metrics } = require('../db');

const hits = new Map();

const userSchema = Joi.object({
  name: Joi.string().min(2).max(100).required(),
  email: Joi.string().email().required(),
  group_name: Joi.string().pattern(/^(401|ББМО-\d{2}-\d{2})$/).required(),
  age: Joi.number().integer().min(16).max(100).default(20),
  course: Joi.number().integer().min(1).max(4).default(2),
  password: Joi.string().min(6).optional(),
  role: Joi.string().valid('user', 'admin', 'moderator').optional(),
});

const querySchema = Joi.object({
  page: Joi.number().integer().min(1).default(1),
  limit: Joi.number().integer().min(1).max(100).default(10),
  group_name: Joi.string().pattern(/^(401|ББМО-\d{2}-\d{2})$/).optional(),
  course: Joi.number().integer().min(1).max(4).optional(),
  age_min: Joi.number().integer().min(16).optional(),
  age_max: Joi.number().integer().max(100).optional(),
  sort: Joi.string().valid('name', '-name', 'age', '-age', 'course', '-course', 'created_at', '-created_at').optional(),
});

async function errorMw(ctx, next) {
  try {
    await next();
  } catch (err) {
    metrics.errors++;
    const status = err.code === 11000 ? 409 : (err.status || 500);
    ctx.status = status;
    ctx.body = { error: err.code === 11000 ? 'Email already exists' : err.message, status };
    if (err.details) ctx.body.details = err.details;
  }
}

async function dbMw(ctx, next) {
  ctx.db = getDb();
  ctx.set('X-Group', '401');
  ctx.set('X-Content-Type-Options', 'nosniff');
  ctx.set('X-Frame-Options', 'DENY');
  await next();
}

async function loggerMw(ctx, next) {
  const t0 = Date.now();
  metrics.requests++;
  await next();
  console.log('[' + new Date().toISOString().slice(0, 19).replace('T', ' ') + '] ' + ctx.method + ' ' + ctx.path + ' -> ' + ctx.status + ' (' + (Date.now() - t0) + 'ms)');
}

async function rateLimitMw(ctx, next) {
  const ip = ctx.ip || 'local';
  const now = Date.now();
  const rec = hits.get(ip) || { count: 0, reset: now + 60000 };
  if (now > rec.reset) { rec.count = 0; rec.reset = now + 60000; }
  rec.count++;
  hits.set(ip, rec);
  if (rec.count > 100) { ctx.status = 429; ctx.body = { error: 'Too many requests', status: 429 }; return; }
  await next();
}

function validate(schema, src = 'body') {
  return async (ctx, next) => {
    const target = src === 'query' ? ctx.query : (ctx.request.body || {});
    const { error, value } = schema.validate(target, { abortEarly: false, stripUnknown: true });
    if (error) {
      ctx.status = 400;
      ctx.body = { error: 'Validation failed', details: error.details.map((d) => ({ field: d.path.join('.'), message: d.message })) };
      return;
    }
    if (src === 'query') ctx.state.query = value;
    else ctx.request.body = value;
    await next();
  };
}

module.exports = { errorMw, dbMw, loggerMw, rateLimitMw, validate, userSchema, querySchema };


