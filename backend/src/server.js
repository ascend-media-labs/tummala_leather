import http from 'node:http';
import { Server } from 'socket.io';
import app from './app.js';
import env from './config/env.js';
import { connectDB, disconnectDB } from './config/db.js';
import { ensureStarterCatalog } from './utils/ensureStarterCatalog.js';
import { registerSocketHandlers } from './sockets/index.js';
import {
  startReservationCleanupJob,
  stopReservationCleanupJob,
} from './jobs/reservationCleanup.job.js';

const server = http.createServer(app);

const io = new Server(server, {
  cors: {
    origin: env.corsOrigins,
    credentials: true,
  },
});

app.set('io', io);
registerSocketHandlers(io);

let isShuttingDown = false;

const shutdown = async (signal) => {
  if (isShuttingDown) return;
  isShuttingDown = true;

  console.log(`\n[SYS] Received ${signal}. Starting graceful shutdown...`);

  const forceExitTimer = setTimeout(() => {
    console.error('[SYS] Graceful shutdown timed out. Forcing exit.');
    process.exit(1);
  }, 10000);
  forceExitTimer.unref();

  try {
    stopReservationCleanupJob();
    await new Promise((resolve) => io.close(resolve));
    await new Promise((resolve) => server.close(resolve));
    await disconnectDB();
    console.log('[SYS] Server and MongoDB connections closed cleanly.');
    process.exit(0);
  } catch (error) {
    console.error(`[SYS] Error during shutdown: ${error.message}`);
    process.exit(1);
  }
};

process.on('SIGINT', () => shutdown('SIGINT'));
process.on('SIGTERM', () => shutdown('SIGTERM'));
process.on('unhandledRejection', (reason) => {
  console.error('[SYS] Unhandled Rejection:', reason);
  shutdown('unhandledRejection');
});
process.on('uncaughtException', (error) => {
  console.error('[SYS] Uncaught Exception:', error);
  shutdown('uncaughtException');
});

const startServer = async () => {
  await connectDB();
  if (env.nodeEnv !== 'test') {
    try {
      const result = await ensureStarterCatalog();
      if (result.seeded) {
        console.log(
          `[CATALOG] Starter catalog ensured (${result.categories} categories, ${result.products} products).`
        );
      }
    } catch (err) {
      console.warn(`[CATALOG] Starter catalog sync skipped: ${err.message}`);
    }
    startReservationCleanupJob();
  }

  server.listen(env.port, () => {
    console.log(`[API] Tummala Group server running on port ${env.port} (${env.nodeEnv})`);
  });
};

startServer();
