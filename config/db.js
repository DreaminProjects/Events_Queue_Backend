import mongoose from 'mongoose';
let retryTimer;
const connectDB = async () => {
  if (mongoose.connection.readyState === 1 || mongoose.connection.readyState === 2) return;
  if (!process.env.MONGO_URI) { console.error('[db] MONGO_URI is not set; API is up but database features are unavailable. Set MONGO_URI and restart.'); return; }
  try {
    await mongoose.connect(process.env.MONGO_URI, { serverSelectionTimeoutMS: 10000 });
    console.log('[db] MongoDB connected successfully.');
  } catch (err) {
    console.error(`[db] MongoDB connection failed (${err?.name || 'Error'}). Check MONGO_URI, Atlas credentials, and Atlas Network Access (allow 0.0.0.0/0 for Render). Retrying in 15s; /health reports db state.`);
    clearTimeout(retryTimer); retryTimer = setTimeout(connectDB, 15000); retryTimer.unref?.();
  }
};
export default connectDB;
