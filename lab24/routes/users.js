const Router = require('@koa/router');
const bcrypt = require('bcryptjs');
const jwt = require('jsonwebtoken');
const UserService = require('../services/userService');
const User = require('../models/user');
const { metrics } = require('../db');
const { validate, userSchema, querySchema } = require('../middleware/common');
const { authMw, requireRole } = require('../middleware/auth');

const router = new Router();
const refreshStore = new Set();

function issueTokens(user) {
  const payload = { userId: String(user._id), email: user.email, role: user.role || 'user' };
  const accessToken = jwt.sign(payload, process.env.JWT_SECRET, { expiresIn: '15m' });
  const refreshToken = jwt.sign(payload, process.env.JWT_REFRESH_SECRET, { expiresIn: '7d' });
  refreshStore.add(refreshToken);
  return { accessToken, refreshToken, expiresIn: 900 };
}

router.get('/health', (ctx) => { ctx.body = { status: 'ok', uptime: Math.round(process.uptime()), db: 'connected' }; });
router.get('/ready', (ctx) => { ctx.body = { ready: true }; });
router.get('/metrics', (ctx) => {
  ctx.type = 'text/plain';
  ctx.body = '# HELP http_requests_total Total requests\n# TYPE http_requests_total counter\nhttp_requests_total ' + metrics.requests + '\n# HELP http_errors_total Total errors\n# TYPE http_errors_total counter\nhttp_errors_total ' + metrics.errors + '\n';
});
router.get('/api-docs', (ctx) => {
  ctx.type = 'html';
  ctx.body = '<html><head><title>Lab 24 Swagger UI</title></head><body style="font-family:sans-serif;padding:24px"><h1>Lab 24 REST API (OpenAPI 3.0)</h1><ul><li>POST /api/auth/register</li><li>POST /api/auth/login</li><li>POST /api/auth/refresh</li><li>POST /api/auth/logout</li><li>GET /api/users?page=1&limit=10&sort=-age</li><li>GET /api/users/search?q=Иван</li><li>GET /api/users/stats</li><li>GET /api/users/export</li><li>POST /api/users (Bearer JWT)</li><li>PUT /api/users/:id (Bearer JWT)</li><li>DELETE /api/users/:id (Bearer JWT)</li><li>GET /api/admin/users (admin role)</li></ul></body></html>';
});

router.post('/api/auth/register', validate(userSchema), async (ctx) => {
  const user = await UserService.create({ ...ctx.request.body, role: ctx.request.body.role || 'user' });
  console.log('[AUTH] Регистрация:', user.email);
  ctx.status = 201;
  ctx.body = { data: { userId: user._id, email: user.email, role: user.role }, ...issueTokens(user) };
});

router.post('/api/auth/login', async (ctx) => {
  const { email, password } = ctx.request.body || {};
  console.log('[AUTH] Попытка входа:', email);
  const user = email ? await User.findByEmail(String(email), true) : null;
  if (!user || !user.password || !(await bcrypt.compare(String(password || ''), user.password))) {
    ctx.status = 401;
    ctx.body = { error: 'Invalid credentials', status: 401 };
    return;
  }
  ctx.body = issueTokens(user);
});

router.post('/api/auth/refresh', (ctx) => {
  const { refreshToken } = ctx.request.body || {};
  if (!refreshToken || !refreshStore.has(refreshToken)) { ctx.status = 401; ctx.body = { error: 'Invalid refresh token', status: 401 }; return; }
  const payload = jwt.verify(refreshToken, process.env.JWT_REFRESH_SECRET);
  const accessToken = jwt.sign({ userId: payload.userId, email: payload.email, role: payload.role }, process.env.JWT_SECRET, { expiresIn: '15m' });
  ctx.body = { accessToken, expiresIn: 900 };
});

router.post('/api/auth/logout', (ctx) => {
  const { refreshToken } = ctx.request.body || {};
  if (refreshToken) refreshStore.delete(refreshToken);
  ctx.body = { ok: true };
});

router.get('/api/users/stats', async (ctx) => { ctx.body = await UserService.stats(); });
router.get('/api/users/search', async (ctx) => { ctx.body = await UserService.search(String(ctx.query.q || '')); });
router.get('/api/users/export', async (ctx) => {
  const { data } = await UserService.list({ page: 1, limit: 100 });
  const lines = ['name,email,group_name,course,age'].concat(data.map((u) => [u.name, u.email, u.group_name, u.course, u.age].join(',')));
  ctx.type = 'text/csv; charset=utf-8';
  ctx.body = lines.join('\n');
});

router.get('/api/users', validate(querySchema, 'query'), async (ctx) => { ctx.body = await UserService.list(ctx.state.query); });
router.get('/api/users/:id', async (ctx) => {
  const user = await UserService.getById(ctx.params.id);
  if (!user) { ctx.status = 404; ctx.body = { error: 'User not found', status: 404 }; return; }
  ctx.body = { data: user };
});

router.post('/api/users', authMw, validate(userSchema), async (ctx) => {
  ctx.status = 201;
  ctx.body = { data: await UserService.create(ctx.request.body) };
});
router.put('/api/users/:id', authMw, async (ctx) => {
  const user = await UserService.update(ctx.params.id, ctx.request.body || {});
  if (!user) { ctx.status = 404; ctx.body = { error: 'User not found', status: 404 }; return; }
  ctx.body = { data: user };
});
router.delete('/api/users/:id', authMw, async (ctx) => {
  if (ctx.user.role !== 'admin' && ctx.user.userId !== ctx.params.id) { ctx.status = 403; ctx.body = { error: 'Forbidden', status: 403 }; return; }
  const del = await UserService.remove(ctx.params.id);
  if (!del) { ctx.status = 404; ctx.body = { error: 'User not found', status: 404 }; return; }
  ctx.body = { deleted: del };
});

router.get('/api/admin/users', authMw, requireRole('admin'), async (ctx) => { ctx.body = await UserService.list({ page: 1, limit: 100 }); });

module.exports = router;
