require('dotenv').config();
const { Pool } = require('pg');

function getEnvString(name, fallback = '') {
  const value = process.env[name];
  if (value === undefined || value === null) return fallback;
  return String(value);
}

function getDbConfig() {
  const connectionString = getEnvString('DATABASE_URL', getEnvString('DB_URL', ''));
  if (connectionString) {
    const config = { connectionString };
    const sslEnv = getEnvString('DB_SSL', '');
    if (sslEnv === 'true' || (!sslEnv && process.env.NODE_ENV === 'production')) {
      config.ssl = { rejectUnauthorized: false };
    }
    return config;
  }

  const config = {
    host: getEnvString('DB_HOST', 'localhost'),
    port: parseInt(getEnvString('DB_PORT', '5432'), 10),
    user: getEnvString('DB_USER', 'postgres'),
    password: getEnvString('DB_PASSWORD', ''),
    database: getEnvString('DB_NAME', 'post_system')
  };

  if (getEnvString('DB_SSL', 'false') === 'true') {
    config.ssl = { rejectUnauthorized: false };
  }

  return config;
}

const pool = new Pool(getDbConfig());

module.exports = {
  pool,
  query: async (text, params) => {
    // Convert ? to $1, $2, $3, etc.
    let index = 1;
    let pgText = text.replace(/\?/g, () => `$${index++}`);

    // If it is an INSERT statement, automatically append RETURNING id
    const isInsert = pgText.trim().toUpperCase().startsWith('INSERT');
    const isUpdateOrDelete = pgText.trim().toUpperCase().startsWith('UPDATE') || pgText.trim().toUpperCase().startsWith('DELETE');
    if (isInsert && !pgText.toUpperCase().includes('RETURNING')) {
      pgText += ' RETURNING id';
    }

    const res = await pool.query(pgText, params);

    // If it was an INSERT, UPDATE, or DELETE, return a mysql2-compatible result object
    if (isInsert) {
      const insertId = res.rows[0] ? res.rows[0].id : null;
      const resultObj = { insertId, affectedRows: res.rowCount };
      return [resultObj, res.fields];
    } else if (isUpdateOrDelete) {
      const resultObj = { affectedRows: res.rowCount };
      return [resultObj, res.fields];
    }

    return [res.rows, res.fields];
  },
  end: () => pool.end()
};

