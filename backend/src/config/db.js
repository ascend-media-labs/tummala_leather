import mysql from 'mysql2/promise';
import env from './env.js';
import { initMySqlSchema } from '../db/schema.js';

let pool = null;
let connected = false;

export function getPool() {
  return pool;
}

export const connectDB = async () => {
  if (!env.mysql.configured) {
    console.warn('[DB] MySQL credentials are not set. Configure MYSQL_* or DB_* env vars to connect.');
    return false;
  }

  try {
    const config = env.mysql.url
      ? env.mysql.url
      : {
          host: env.mysql.host,
          port: env.mysql.port,
          user: env.mysql.user,
          password: env.mysql.password,
          database: env.mysql.database,
          waitForConnections: true,
          connectionLimit: 10,
          queueLimit: 0,
          ...(env.mysql.ssl ? { ssl: { rejectUnauthorized: false } } : {}),
        };

    pool = mysql.createPool(config);
    await pool.query('SELECT 1');
    await initMySqlSchema(pool);
    connected = true;
    console.log(`[DB] Connected to MySQL database "${env.mysql.database}"`);
    return true;
  } catch (error) {
    console.error(`[DB] MySQL connection failed: ${error.message}`);
    connected = false;
    return false;
  }
};

export const disconnectDB = async () => {
  if (pool) {
    await pool.end();
    pool = null;
    connected = false;
  }
};

export const getDbStateLabel = () => (connected ? 'connected' : 'disconnected');

export const isDbReady = () => Boolean(pool && connected);

export const pingDb = async () => {
  if (!pool) return false;
  try {
    await pool.query('SELECT 1');
    return true;
  } catch {
    return false;
  }
};

export async function withTransaction(fn) {
  if (!pool) {
    throw new Error('Database is not connected');
  }
  const conn = await pool.getConnection();
  try {
    await conn.beginTransaction();
    const result = await fn(conn);
    await conn.commit();
    return result;
  } catch (err) {
    await conn.rollback();
    throw err;
  } finally {
    conn.release();
  }
}
