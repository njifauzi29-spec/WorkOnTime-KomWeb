const { Pool } = require('pg');
require('dotenv').config();

const hasDatabaseUrl = Boolean(process.env.DATABASE_URL);
const useSsl =
  hasDatabaseUrl ||
  process.env.DB_SSL === 'true' ||
  process.env.NODE_ENV === 'production';

const pool = new Pool(
  hasDatabaseUrl
    ? {
        connectionString: process.env.DATABASE_URL,
        ssl: { rejectUnauthorized: false }
      }
    : {
        host: process.env.DB_HOST || 'localhost',
        port: Number(process.env.DB_PORT || 5432),
        user: process.env.DB_USER || 'postgres',
        password: process.env.DB_PASSWORD || '',
        database: process.env.DB_NAME || 'work_on_time',
        ssl: useSsl ? { rejectUnauthorized: false } : false
      }
);

module.exports = pool;