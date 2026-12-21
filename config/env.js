const REQUIRED_PROD = ['MONGO_URI','JWT_SECRET'];
const OPTIONAL_GROUPS = {
  'Google OAuth': ['GOOGLE_CLIENT_ID','GOOGLE_CLIENT_SECRET'],
  'Cloudinary uploads': ['CLOUDINARY_CLOUD_NAME','CLOUDINARY_API_KEY','CLOUDINARY_API_SECRET'],
  'SMTP email': ['SMTP_HOST','SMTP_USER','SMTP_PASS'],
  'eSewa payments': ['ESEWA_MERCHANT_ID','ESEWA_SECRET_KEY'],
  'Khalti payments': ['KHALTI_SECRET_KEY'],
};
export function validateEnv(env = process.env) {
  const missing = REQUIRED_PROD.filter(k => !env[k]);
  if (missing.length) {
    const msg = `Missing required environment variable(s): ${missing.join(', ')}. Set them in Render (Environment tab) or your local .env — see .env.example.`;
    if (env.NODE_ENV === 'production') throw new Error(msg);
    console.warn(`[env] WARNING: ${msg} Continuing in non-production; DB/auth will not work until set.`);
  }
  for (const [name, keys] of Object.entries(OPTIONAL_GROUPS)) {
    const miss = keys.filter(k => !env[k]);
    if (miss.length) console.warn(`[env] Optional integration not configured: ${name} (missing ${miss.join(', ')}). Related features will be unavailable.`);
  }
  if (!env.FRONTEND_URL) console.warn('[env] FRONTEND_URL not set; CORS/email/payment redirects will only allow local dev origins.');
  return { missing };
}
