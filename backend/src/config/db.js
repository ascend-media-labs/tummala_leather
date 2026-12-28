import mongoose from 'mongoose';
import env from './env.js';

let listenersRegistered = false;

function registerDbListeners() {
  if (listenersRegistered) return;
  listenersRegistered = true;

  mongoose.connection.on('connected', () => {
    console.log(`[DB] Connected to MongoDB database "${mongoose.connection.name}"`);
  });

  mongoose.connection.on('error', (err) => {
    console.error(`[DB] MongoDB connection error: ${err.message}`);
  });

  mongoose.connection.on('disconnected', () => {
    console.warn('[DB] MongoDB disconnected');
  });
}

export const connectDB = async () => {
  if (!env.mongoUri) {
    console.warn('[DB] MONGODB_URI is not set. Configure it in backend/.env to connect to MongoDB.');
    return false;
  }

  registerDbListeners();

  try {
    await mongoose.connect(env.mongoUri, {
      dbName: env.dbName,
      retryWrites: true,
      w: 'majority',
      maxPoolSize: 10,
      serverSelectionTimeoutMS: 5000,
      socketTimeoutMS: 45000,
    });
    return true;
  } catch (error) {
    console.error(`[DB] Connection failed: ${error.message}`);
    return false;
  }
};

export const disconnectDB = async () => {
  if (mongoose.connection.readyState !== 0) {
    await mongoose.connection.close();
  }
};

export const getDbStateLabel = () => {
  const states = {
    0: 'disconnected',
    1: 'connected',
    2: 'connecting',
    3: 'disconnecting',
  };
  return states[mongoose.connection.readyState] || 'unknown';
};

export const isDbReady = () => mongoose.connection.readyState === 1;

export const pingDb = async () => {
  if (!isDbReady() || !mongoose.connection.db) {
    return false;
  }
  await mongoose.connection.db.admin().ping();
  return true;
};
