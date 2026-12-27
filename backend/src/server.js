import http from 'node:http';
import express from 'express';
import cors from 'cors';
import helmet from 'helmet';
import cookieParser from 'cookie-parser';
import env from './config/env.js';
import { connectDB, disconnectDB } from './config/db.js';
import healthRoutes from './routes/healthRoutes.js';
import matchRoutes from './routes/matchRoutes.js';
import authRoutes from './routes/authRoutes.js';
import adminRoutes from './routes/adminRoutes.js';
import predictionRoutes from './routes/predictionRoutes.js';
import leaderboardRoutes from './routes/leaderboardRoutes.js';
import chatRoutes from './routes/chatRoutes.js';
import { errorHandler, notFoundHandler } from './middleware/errorHandler.js';
import { closeWebSocketServer, initWebSocketServer } from './services/websocketService.js';
import {
  ensureDemoMatch,
  startDemoSimulator,
  stopDemoSimulator,
} from './services/demoSimulatorService.js';

const app = express();

// Security & middleware
app.use(helmet());
app.use(
  cors({
    origin: env.clientUrl,
    credentials: true,
  })
);
app.use(express.json());
app.use(express.urlencoded({ extended: true }));
app.use(cookieParser());

// API routes
app.use('/api/health', healthRoutes);
app.use('/api/auth', authRoutes);
app.use('/api/admin', adminRoutes);
app.use('/api/matches', matchRoutes);
app.use('/api/predictions', predictionRoutes);
app.use('/api/leaderboard', leaderboardRoutes);
app.use('/api/chat', chatRoutes);

// Error handling
app.use(notFoundHandler);
app.use(errorHandler);

const server = http.createServer(app);

async function startServer() {
  const dbConnected = await connectDB();

  initWebSocketServer(server);

  server.listen(env.port, async () => {
    console.log(
      `[SERVER] Krikbuzz Live API running on http://localhost:${env.port} (${env.nodeEnv})`
    );

    if (dbConnected) {
      try {
        await ensureDemoMatch();
        console.log('[SEED] Demo match ("demo") and innings 1 initialized');

        if (env.enableDemoSimulator) {
          await startDemoSimulator(env.demoIntervalMs);
        }
      } catch (err) {
        console.error(`[SEED] Demo initialization failed: ${err.message}`);
      }
    } else if (env.enableDemoSimulator) {
      console.warn(
        '[SIM] ENABLE_DEMO_SIMULATOR=true, but MongoDB is not connected. Simulator not started.'
      );
    }
  });
}

async function shutdown(signal) {
  console.log(`\n[SERVER] Received ${signal}. Shutting down gracefully...`);
  stopDemoSimulator();
  await closeWebSocketServer();

  server.close(async () => {
    await disconnectDB();
    process.exit(0);
  });
}

process.on('SIGINT', () => shutdown('SIGINT'));
process.on('SIGTERM', () => shutdown('SIGTERM'));

startServer().catch((err) => {
  console.error('[SERVER] Failed to start:', err.message);
  process.exit(1);
});

export { app, server };
export default app;
