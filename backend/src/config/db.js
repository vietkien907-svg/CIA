const { Pool } = require('pg');

const connectionString = process.env.DATABASE_URL;

const pool = new Pool({
  connectionString,
  ssl: connectionString && !connectionString.includes('localhost')
    ? { rejectUnauthorized: false }
    : false,
  max: 10,
  idleTimeoutMillis: 30000,
});

pool.on('error', (err) => {
  console.error('[PostgreSQL Pool Error]', err.message);
});

async function checkDbConnection() {
  if (!connectionString) {
    return { ok: false, message: 'Chưa cấu hình DATABASE_URL trong backend/.env' };
  }
  try {
    const res = await pool.query('SELECT NOW() AS server_time');
    return { ok: true, serverTime: res.rows[0].server_time };
  } catch (err) {
    return { ok: false, message: err.message };
  }
}

module.exports = { pool, checkDbConnection };
