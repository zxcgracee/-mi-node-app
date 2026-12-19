const jwt = require('jsonwebtoken');

function authMw(ctx, next) {
  const hdr = ctx.headers.authorization || '';
  const token = hdr.startsWith('Bearer ') ? hdr.slice(7) : null;
  if (!token) { ctx.status = 401; ctx.body = { error: 'Unauthorized', status: 401 }; return; }
  try {
    ctx.user = jwt.verify(token, process.env.JWT_SECRET);
  } catch (e) {
    ctx.status = 401;
    ctx.body = { error: e.name === 'TokenExpiredError' ? 'Token expired, please refresh' : 'Invalid token', status: 401 };
    return;
  }
  return next();
}

function requireRole(role) {
  return async (ctx, next) => {
    if (!ctx.user || ctx.user.role !== role) {
      ctx.status = 403;
      ctx.body = { error: 'Forbidden: ' + role + ' role required', status: 403 };
      return;
    }
    await next();
  };
}

module.exports = { authMw, requireRole };
