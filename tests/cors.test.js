import test from 'node:test';
import assert from 'node:assert/strict';
import { isOriginAllowed, allowedOrigins, healthPayload } from '../config/cors.js';
import { validateEnv } from '../config/env.js';

const prod = { NODE_ENV: 'production', FRONTEND_URL: 'https://app.example.com/', CORS_ORIGINS: 'https://admin.example.com, https://x.example.com' };
test('allows FRONTEND_URL and CORS_ORIGINS, rejects others in production', () => {
  assert.equal(isOriginAllowed('https://app.example.com', prod), true);
  assert.equal(isOriginAllowed('https://admin.example.com', prod), true);
  assert.equal(isOriginAllowed('https://evil.example.com', prod), false);
  assert.equal(isOriginAllowed('http://localhost:5173', prod), false);
  assert.equal(isOriginAllowed(undefined, prod), true); // curl/Postman
});
test('localhost allowed outside production', () => {
  assert.equal(isOriginAllowed('http://localhost:5173', { NODE_ENV: 'development' }), true);
});
test('vercel previews only when explicitly enabled', () => {
  assert.equal(isOriginAllowed('https://my-app-git-x.vercel.app', prod), false);
  assert.equal(isOriginAllowed('https://my-app-git-x.vercel.app', { ...prod, ALLOW_VERCEL_PREVIEWS: 'true' }), true);
  assert.equal(isOriginAllowed('https://vercel.app.evil.com', { ...prod, ALLOW_VERCEL_PREVIEWS: 'true' }), false);
});
test('allowedOrigins dedupes and strips trailing slash', () => {
  assert.deepEqual(allowedOrigins(prod), ['https://app.example.com', 'https://admin.example.com', 'https://x.example.com']);
});
test('health payload reflects db state', () => {
  assert.equal(healthPayload({ readyState: 1, uptime: 12.6 }).ok, true);
  const down = healthPayload({ readyState: 0 });
  assert.equal(down.ok, false); assert.equal(down.db, 'disconnected'); assert.equal(down.service, 'eventqueue-backend');
});
test('validateEnv fails fast in production without required vars', () => {
  assert.throws(() => validateEnv({ NODE_ENV: 'production' }), /MONGO_URI, JWT_SECRET/);
  assert.doesNotThrow(() => validateEnv({ NODE_ENV: 'production', MONGO_URI: 'x', JWT_SECRET: 'y' }));
});
