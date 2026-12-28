import dotenv from 'dotenv';
import { z } from 'zod';

dotenv.config();

const envSchema = z.object({
  NODE_ENV: z.enum(['development', 'test', 'production']).default('development'),
  PORT: z.coerce.number().int().positive().default(5000),
  MONGODB_URI: z.string().trim().optional().default(''),
  MYSQL_URL: z.string().trim().optional().default(''),
  DATABASE_URL: z.string().trim().optional().default(''),
  MYSQL_HOST: z.string().trim().optional().default(''),
  MYSQL_PORT: z.coerce.number().int().positive().default(3306),
  MYSQL_USER: z.string().trim().optional().default(''),
  MYSQL_PASSWORD: z.string().optional().default(''),
  MYSQL_DATABASE: z.string().trim().optional().default(''),
  MYSQL_SSL: z.enum(['true', 'false']).optional().default('false'),
  DB_HOST: z.string().trim().optional().default(''),
  DB_PORT: z.coerce.number().int().positive().default(3306),
  DB_USER: z.string().trim().optional().default(''),
  DB_PASSWORD: z.string().optional().default(''),
  DB_NAME: z.string().trim().min(1).default('tummala_group'),
  FRONTEND_URL: z.string().trim().default('http://localhost:5173'),
  CORS_ORIGIN: z.string().trim().default('http://localhost:5173'),
  COOKIE_DOMAIN: z.string().trim().optional().default(''),
  COOKIE_SAME_SITE: z.enum(['lax', 'strict', 'none']).default('lax'),
  JWT_ACCESS_SECRET: z
    .string()
    .min(16, 'JWT_ACCESS_SECRET must be at least 16 characters')
    .default('dev_access_secret_change_in_production'),
  JWT_ACCESS_EXPIRES_IN: z.string().default('15m'),
  JWT_REFRESH_SECRET: z
    .string()
    .min(16, 'JWT_REFRESH_SECRET must be at least 16 characters')
    .default('dev_refresh_secret_change_in_production'),
  JWT_REFRESH_EXPIRES_IN: z.string().default('7d'),
  RATE_LIMIT_WINDOW_MS: z.coerce.number().int().positive().default(15 * 60 * 1000),
  RATE_LIMIT_MAX: z.coerce.number().int().positive().default(300),
  RAZORPAY_MODE: z.enum(['test', 'live']).default('test'),
  RAZORPAY_KEY_ID: z.string().optional().default(''),
  RAZORPAY_KEY_SECRET: z.string().optional().default(''),
  RAZORPAY_WEBHOOK_SECRET: z.string().optional().default(''),
  SHIPROCKET_MODE: z.enum(['sandbox', 'live']).default('sandbox'),
  SHIPROCKET_EMAIL: z.string().optional().default(''),
  SHIPROCKET_PASSWORD: z.string().optional().default(''),
  SHIPROCKET_WEBHOOK_TOKEN: z.string().optional().default(''),
  CLOUDINARY_CLOUD_NAME: z.string().optional().default(''),
  CLOUDINARY_API_KEY: z.string().optional().default(''),
  CLOUDINARY_API_SECRET: z.string().optional().default(''),
  SMTP_HOST: z.string().optional().default(''),
  SMTP_PORT: z.coerce.number().int().positive().default(587),
  SMTP_USER: z.string().optional().default(''),
  SMTP_PASS: z.string().optional().default(''),
  SMTP_FROM: z.string().optional().default('no-reply@tummalagroup.com'),
});

const parsed = envSchema.safeParse(process.env);

if (!parsed.success) {
  console.error('[ENV] Invalid environment configuration:', parsed.error.flatten().fieldErrors);
  process.exit(1);
}

const data = parsed.data;

const mysqlHost = data.MYSQL_HOST || data.DB_HOST || '';
const mysqlUser = data.MYSQL_USER || data.DB_USER || '';
const mysqlPassword = data.MYSQL_PASSWORD || data.DB_PASSWORD || '';
const mysqlDatabase = data.MYSQL_DATABASE || data.DB_NAME || 'tummala_group';
const mysqlPort = data.MYSQL_HOST ? data.MYSQL_PORT : data.DB_PORT;
const mysqlUrl = data.MYSQL_URL || data.DATABASE_URL || '';

if (data.NODE_ENV === 'production' && !mysqlUrl && !mysqlHost && !mysqlUser) {
  console.warn('[ENV] MySQL credentials are not configured yet; starting server in degraded mode until MySQL is configured.');
}

const corsOrigins = Array.from(
  new Set(
    [data.FRONTEND_URL, ...data.CORS_ORIGIN.split(',')]
      .map((origin) => origin.trim())
      .filter(Boolean)
  )
);

const env = {
  nodeEnv: data.NODE_ENV,
  port: data.PORT,
  mongoUri: data.MONGODB_URI,
  mysql: {
    url: mysqlUrl,
    host: mysqlHost || '127.0.0.1',
    port: mysqlPort,
    user: mysqlUser,
    password: mysqlPassword,
    database: mysqlDatabase,
    ssl: data.MYSQL_SSL === 'true',
    configured: Boolean(mysqlUrl || (mysqlUser && mysqlDatabase)),
  },
  dbName: mysqlDatabase,
  frontendUrl: data.FRONTEND_URL,
  corsOrigins,
  cookieDomain: data.COOKIE_DOMAIN || undefined,
  cookieSameSite: data.COOKIE_SAME_SITE,
  jwtAccessSecret: data.JWT_ACCESS_SECRET,
  jwtAccessExpiresIn: data.JWT_ACCESS_EXPIRES_IN,
  jwtRefreshSecret: data.JWT_REFRESH_SECRET,
  jwtRefreshExpiresIn: data.JWT_REFRESH_EXPIRES_IN,
  rateLimitWindowMs: data.RATE_LIMIT_WINDOW_MS,
  rateLimitMax: data.RATE_LIMIT_MAX,
  razorpayMode: data.RAZORPAY_MODE,
  shiprocketMode: data.SHIPROCKET_MODE,
  smtp: {
    host: data.SMTP_HOST,
    port: data.SMTP_PORT,
    user: data.SMTP_USER,
    pass: data.SMTP_PASS,
    from: data.SMTP_FROM,
  },
};

export default env;
