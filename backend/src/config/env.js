const dotenv = require('dotenv');
const path = require('path');

dotenv.config({ path: path.resolve(__dirname, '../../.env') });

const FALLBACK_DB_URL = 'postgresql://mediqueue_db_4k5d_user:TilsWAhrGi97728lGAuaUQWbOXfISbQe@dpg-dc65guui0phs73fsg1sg-a/mediqueue_db_4k5d';

if (!process.env.DATABASE_URL) {
  process.env.DATABASE_URL = FALLBACK_DB_URL;
}

module.exports = {
  PORT: process.env.PORT || 3000,
  NODE_ENV: process.env.NODE_ENV || 'production',
  DATABASE_URL: process.env.DATABASE_URL || FALLBACK_DB_URL,
  JWT_SECRET: process.env.JWT_SECRET || 'mediqueue_super_secret_jwt_2026_himanshu_prod',
  JWT_EXPIRES_IN: process.env.JWT_EXPIRES_IN || '7d',
  FRONTEND_URL: process.env.FRONTEND_URL || 'https://mediqueue-3.onrender.com',
};
