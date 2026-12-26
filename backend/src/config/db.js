import mongoose from 'mongoose';
import env from './env.js';

export async function connectDB() {
  if (!env.mongodbUri || env.mongodbUri === 'your_mongodb_connection_string') {
    console.warn(
      '[DB] MONGODB_URI is not configured. Skipping MongoDB connection. ' +
        'Set a valid MONGODB_URI in backend/.env to enable database connectivity.'
    );
    return false;
  }

  try {
    const conn = await mongoose.connect(env.mongodbUri, {
      serverSelectionTimeoutMS: 5000,
    });
    console.log(`[DB] MongoDB connected: ${conn.connection.host}`);
    return true;
  } catch (error) {
    console.error(`[DB] MongoDB connection failed: ${error.message}`);
    return false;
  }
}

export async function disconnectDB() {
  if (mongoose.connection.readyState !== 0) {
    await mongoose.disconnect();
    console.log('[DB] MongoDB disconnected');
  }
}
