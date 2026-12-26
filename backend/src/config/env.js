import dotenv from 'dotenv';

dotenv.config();

const env = {
  port: Number(process.env.PORT) || 5000,
  mongodbUri: process.env.MONGODB_URI || '',
  jwtSecret: process.env.JWT_SECRET || '',
  clientUrl: process.env.CLIENT_URL || 'http://localhost:5173',
  nodeEnv: process.env.NODE_ENV || 'development',
  isProduction: process.env.NODE_ENV === 'production',
  enableDemoSimulator: process.env.ENABLE_DEMO_SIMULATOR === 'true',
  demoIntervalMs: Number(process.env.DEMO_INTERVAL_MS) || 3000,
};

export default env;
