// Pure CORS origin logic (unit-tested in tests/cors.test.js).
const LOCAL_ORIGINS = [
  'http://localhost:5173','http://127.0.0.1:5173',
  'http://localhost:3000','http://127.0.0.1:3000',
  'http://localhost:4173','http://127.0.0.1:4173',
];
export function allowedOrigins(env = process.env) {
  const list = new Set();
  const add = (v) => { if (v) v.split(',').map(s=>s.trim().replace(/\/$/,'')).filter(Boolean).forEach(o=>list.add(o)); };
  add(env.FRONTEND_URL); add(env.CORS_ORIGINS);
  if (env.NODE_ENV !== 'production') LOCAL_ORIGINS.forEach(o=>list.add(o));
  return [...list];
}
export function isOriginAllowed(origin, env = process.env) {
  if (!origin) return true; // curl / Postman / server-to-server
  const clean = origin.replace(/\/$/,'');
  if (allowedOrigins(env).includes(clean)) return true;
  if (env.ALLOW_VERCEL_PREVIEWS === 'true') {
    try { const h = new URL(clean).hostname; if (h === 'vercel.app' || h.endsWith('.vercel.app')) return true; } catch {}
  }
  return false;
}
export function corsOrigin(env = process.env) {
  return (origin, callback) => callback(null, isOriginAllowed(origin, env));
}
export function healthPayload({ readyState = 0, uptime = process.uptime(), now = new Date() } = {}) {
  const states = ['disconnected','connected','connecting','disconnecting'];
  const db = states[readyState] ?? 'unknown';
  return { ok: db === 'connected', service: 'eventqueue-backend', db, uptime: Math.round(uptime), time: now.toISOString() };
}
