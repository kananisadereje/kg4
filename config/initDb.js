require('dotenv').config();
const { Client } = require('pg');
const bcrypt = require('bcryptjs');

async function safeAlter(client, sql) {
  try {
    await client.query(sql);
  } catch (err) {
    // Ignore columns that already exist or other harmless issues
    const harmless = ['42701', '42P07']; // Duplicate column, duplicate table/relation
    if (!harmless.includes(err.code)) {
      console.warn(`Migration step skipped (${err.code}):`, sql.slice(0, 80));
    }
  }
}

function getEnvString(name, fallback = '') {
  const value = process.env[name];
  if (value === undefined || value === null) return fallback;
  return String(value);
}

function getDbConfig(useDatabase = true) {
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
    database: useDatabase ? getEnvString('DB_NAME', 'post_system') : 'postgres'
  };

  if (getEnvString('DB_SSL', 'false') === 'true') {
    config.ssl = { rejectUnauthorized: false };
  }

  return config;
}

async function initDb() {
  const dbName = getEnvString('DB_NAME', 'post_system');
  const connectionString = getEnvString('DATABASE_URL', getEnvString('DB_URL', ''));

  if (!connectionString) {
    const tempClient = new Client(getDbConfig(false));

    try {
      await tempClient.connect();
      const res = await tempClient.query('SELECT 1 FROM pg_database WHERE datname = $1', [dbName]);
      if (res.rowCount === 0) {
        await tempClient.query(`CREATE DATABASE "${dbName}"`);
        console.log(`Created database "${dbName}".`);
      }
    } catch (err) {
      console.error('Error checking/creating database:', err.message);
    } finally {
      await tempClient.end();
    }
  }

  const client = new Client(getDbConfig(true));

  await client.connect();

  // ---- users ----
  await client.query(`
    CREATE TABLE IF NOT EXISTS users (
      id SERIAL PRIMARY KEY,
      name VARCHAR(100) NOT NULL,
      email VARCHAR(150) NOT NULL UNIQUE,
      password VARCHAR(255),
      google_id VARCHAR(100),
      is_verified BOOLEAN NOT NULL DEFAULT FALSE,
      email_otp VARCHAR(10),
      email_otp_expires TIMESTAMP,
      role VARCHAR(20) NOT NULL DEFAULT 'user',
      status VARCHAR(20) NOT NULL DEFAULT 'active',
      phone VARCHAR(30),
      profile_image VARCHAR(255),
      bio TEXT,
      education VARCHAR(255),
      age INT,
      gender VARCHAR(20),
      address VARCHAR(255),
      occupation VARCHAR(255),
      reset_token VARCHAR(255),
      reset_token_expires TIMESTAMP,
      created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
      updated_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP
    )
  `);

  // Run alters to ensure columns exist (backward compatibility upgrades)
  await safeAlter(client, "ALTER TABLE users ADD COLUMN phone VARCHAR(30)");
  await safeAlter(client, "ALTER TABLE users ADD COLUMN profile_image VARCHAR(255)");
  await safeAlter(client, "ALTER TABLE users ADD COLUMN bio TEXT");
  await safeAlter(client, "ALTER TABLE users ADD COLUMN education VARCHAR(255)");
  await safeAlter(client, "ALTER TABLE users ADD COLUMN age INT");
  await safeAlter(client, "ALTER TABLE users ADD COLUMN gender VARCHAR(20)");
  await safeAlter(client, "ALTER TABLE users ADD COLUMN address VARCHAR(255)");
  await safeAlter(client, "ALTER TABLE users ADD COLUMN occupation VARCHAR(255)");
  await safeAlter(client, "ALTER TABLE users ADD COLUMN reset_token VARCHAR(255)");
  await safeAlter(client, "ALTER TABLE users ADD COLUMN reset_token_expires TIMESTAMP");
  // Google OAuth + email OTP columns
  await safeAlter(client, "ALTER TABLE users ADD COLUMN google_id VARCHAR(100)");
  await safeAlter(client, "ALTER TABLE users ADD COLUMN is_verified BOOLEAN NOT NULL DEFAULT FALSE");
  await safeAlter(client, "ALTER TABLE users ADD COLUMN email_otp VARCHAR(10)");
  await safeAlter(client, "ALTER TABLE users ADD COLUMN email_otp_expires TIMESTAMP");
  // Make password nullable for Google-only accounts
  await safeAlter(client, "ALTER TABLE users ALTER COLUMN password DROP NOT NULL");

  // ---- posts ----
  await client.query(`
    CREATE TABLE IF NOT EXISTS posts (
      id SERIAL PRIMARY KEY,
      user_id INT NOT NULL,
      title VARCHAR(200),
      content TEXT,
      status VARCHAR(20) NOT NULL DEFAULT 'pending',
      admin_note VARCHAR(255),
      reviewed_by INT,
      created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
      updated_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
      FOREIGN KEY (user_id) REFERENCES users(id) ON DELETE CASCADE,
      FOREIGN KEY (reviewed_by) REFERENCES users(id) ON DELETE SET NULL
    )
  `);

  // ---- post_media ----
  await client.query(`
    CREATE TABLE IF NOT EXISTS post_media (
      id SERIAL PRIMARY KEY,
      post_id INT NOT NULL,
      file_path VARCHAR(255) NOT NULL,
      media_type VARCHAR(20) NOT NULL,
      created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
      FOREIGN KEY (post_id) REFERENCES posts(id) ON DELETE CASCADE
    )
  `);

  // ---- messages ----
  await client.query(`
    CREATE TABLE IF NOT EXISTS messages (
      id SERIAL PRIMARY KEY,
      sender_id INT NOT NULL,
      receiver_id INT NOT NULL,
      body TEXT NULL,
      attachment_path VARCHAR(255) NULL,
      attachment_type VARCHAR(20) NULL,
      reply_to_id INT NULL,
      is_read SMALLINT NOT NULL DEFAULT 0,
      is_edited SMALLINT NOT NULL DEFAULT 0,
      created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
      FOREIGN KEY (sender_id) REFERENCES users(id) ON DELETE CASCADE,
      FOREIGN KEY (receiver_id) REFERENCES users(id) ON DELETE CASCADE,
      FOREIGN KEY (reply_to_id) REFERENCES messages(id) ON DELETE SET NULL
    )
  `);

  // ---- post_likes ----
  await client.query(`
    CREATE TABLE IF NOT EXISTS post_likes (
      id SERIAL PRIMARY KEY,
      post_id INT NOT NULL,
      user_id INT NOT NULL,
      created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
      FOREIGN KEY (post_id) REFERENCES posts(id) ON DELETE CASCADE,
      FOREIGN KEY (user_id) REFERENCES users(id) ON DELETE CASCADE,
      UNIQUE (post_id, user_id)
    )
  `);

  // ---- post_comments ----
  await client.query(`
    CREATE TABLE IF NOT EXISTS post_comments (
      id SERIAL PRIMARY KEY,
      post_id INT NOT NULL,
      user_id INT NOT NULL,
      body VARCHAR(1000) NOT NULL,
      created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
      FOREIGN KEY (post_id) REFERENCES posts(id) ON DELETE CASCADE,
      FOREIGN KEY (user_id) REFERENCES users(id) ON DELETE CASCADE
    )
  `);

  // ---- meetings ----
  await client.query(`
    CREATE TABLE IF NOT EXISTS meetings (
      id SERIAL PRIMARY KEY,
      title VARCHAR(255) NOT NULL,
      host_id INT NOT NULL,
      participant_id INT NOT NULL,
      room_name VARCHAR(100) NOT NULL UNIQUE,
      status VARCHAR(20) NOT NULL DEFAULT 'scheduled',
      scheduled_at TIMESTAMP NULL,
      created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
      FOREIGN KEY (host_id) REFERENCES users(id) ON DELETE CASCADE,
      FOREIGN KEY (participant_id) REFERENCES users(id) ON DELETE CASCADE
    )
  `);

  // ---- session (for connect-pg-simple) ----
  await client.query(`
    CREATE TABLE IF NOT EXISTS "session" (
      "sid" varchar NOT NULL COLLATE "default" PRIMARY KEY,
      "sess" json NOT NULL,
      "expire" timestamp(6) NOT NULL
    )
  `);
  await client.query(`
    CREATE INDEX IF NOT EXISTS "IDX_session_expire" ON "session" ("expire")
  `);

  // Seed a default admin if none exists yet
  const resAdmins = await client.query("SELECT id FROM users WHERE role = 'admin' LIMIT 1");
  if (resAdmins.rowCount === 0) {
    const name = process.env.DEFAULT_ADMIN_NAME || 'Super Admin';
    const email = process.env.DEFAULT_ADMIN_EMAIL || 'admin@example.com';
    const plainPassword = process.env.DEFAULT_ADMIN_PASSWORD || 'Admin@123';
    const hashed = await bcrypt.hash(plainPassword, 10);

    await client.query(
      "INSERT INTO users (name, email, password, role, status) VALUES ($1, $2, $3, 'admin', 'active')",
      [name, email, hashed]
    );
    console.log(`Seeded default admin -> email: ${email} | password: ${plainPassword}`);
  }

  await client.end();
  console.log('Database ready.');
}

module.exports = initDb;

if (require.main === module) {
  initDb()
    .then(() => process.exit(0))
    .catch((err) => {
      console.error('DB init failed:', err);
      process.exit(1);
    });
}
