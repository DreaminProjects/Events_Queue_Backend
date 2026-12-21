# EventQueue Backend

Express 5 (ESM) + Mongoose 9 + Socket.io API for EventQueue: auth (email + optional
Google OAuth), events, products, venues, orders/bookings, organizer requests,
payments (eSewa/Khalti), blogs, communities + realtime chat, analytics,
notifications, reviews, refunds, recommendations. Image uploads via Cloudinary,
password-reset email via SMTP (nodemailer).

## Local run

```bash
cp .env.example .env   # fill MONGO_URI + JWT_SECRET at minimum
npm ci
npm run dev            # node --watch server.js  (npm start for plain node)
npm test               # node:test unit tests (CORS, health, env validation)
```

- `GET /` → service info. `GET /health` → `{ ok, service, db, uptime, time }`
  (`ok:false, db:"disconnected"` while MongoDB is unreachable; the server still
  listens and retries the DB connection every 15s).

## Environment variables

**Required:** `MONGO_URI`, `JWT_SECRET` (server refuses to start in production
without them), `FRONTEND_URL` (CORS allowlist + email/payment/OAuth redirects).

**Optional** (feature disabled / 503 or upload/email failure without them; the
server logs a warning at boot): `CORS_ORIGINS` (comma-separated extra origins),
`ALLOW_VERCEL_PREVIEWS=true` (allow any `*.vercel.app`), `JWT_EXPIRES_IN`,
`GOOGLE_CLIENT_ID`/`GOOGLE_CLIENT_SECRET`/`GOOGLE_CALLBACK_URL`,
`CLOUDINARY_CLOUD_NAME`/`CLOUDINARY_API_KEY`/`CLOUDINARY_API_SECRET`,
`SMTP_HOST`/`SMTP_PORT`/`SMTP_USER`/`SMTP_PASS`/`FROM_EMAIL`,
`ESEWA_MERCHANT_ID`/`ESEWA_SECRET_KEY`/`ESEWA_ENVIRONMENT=test`,
`KHALTI_SECRET_KEY`/`KHALTI_ENVIRONMENT=test`. `PORT` is set by Render.
See `.env.example`.

## Deploy tomorrow: MongoDB Atlas (free) + Render (free)

### 1. MongoDB Atlas
1. cloud.mongodb.com → create a free **M0** cluster (any nearby region).
2. **Database Access** → add a database user (username + strong password; save both).
3. **Network Access** → Add IP Address → **Allow access from anywhere (0.0.0.0/0)**.
   Render free services don't have a fixed outbound IP, so this is required;
   the database user/password is your protection.
4. **Connect → Drivers** → copy the `mongodb+srv://...` string, replace
   `<password>`, and add a db name before `?`, e.g. `...mongodb.net/eventqueue?retryWrites=true&w=majority`.
   That is `MONGO_URI`.

### 2. Render
1. render.com → **New → Blueprint** → connect this GitHub repo. Render reads
   `render.yaml` (free web service, build `npm ci --ignore-scripts`, start
   `npm start`, health check `/health`).
   Manual alternative: New → Web Service → Node, same build/start commands,
   health check path `/health`.
2. Fill env vars when prompted (or later under **Environment**):
   `MONGO_URI` (above), `JWT_SECRET` (any long random string — generate one,
   don't reuse a password), `FRONTEND_URL` (your deployed frontend URL, no
   trailing slash; use `http://localhost:5173` temporarily if the frontend
   isn't deployed yet, then update). Optional vars per the list above.
3. Deploy, then open `https://<service>.onrender.com/health` — expect
   `{"ok":true,"db":"connected",...}`. `ok:false` = check `MONGO_URI` and the
   Atlas Network Access step; logs under Render → Logs say why.

### 3. Wire the frontend + Google
1. Frontend env: `VITE_API_URL=https://<service>.onrender.com` (check the
   frontend code for its exact variable name / whether it expects a `/api`
   suffix), redeploy the frontend, then set this backend's `FRONTEND_URL` to
   the final frontend URL and redeploy/restart the backend.
2. Google OAuth (only if using it): in Google Cloud Console add authorized
   redirect URI `https://<service>.onrender.com/api/auth/google/callback` and
   set `GOOGLE_CALLBACK_URL` to exactly that.
3. Payments stay in **test** mode (`ESEWA_ENVIRONMENT=test`,
   `KHALTI_ENVIRONMENT=test`) until you have live merchant credentials.

Notes: Render free services sleep after ~15 min idle — first request after a
nap takes ~30–60s. Socket.io runs on the same port/service.
