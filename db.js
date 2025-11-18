// db.js — manejador centralizado de MySQL + migrations
import 'dotenv/config';
import fs from 'node:fs/promises';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import mysql from 'mysql2/promise';

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const MIGRATIONS_PATH = path.join(__dirname, 'migrations.sql');

let pool;
let ensurePromise;

async function createPoolIfNeeded() {
  if (pool) return pool;
  const {
    DB_HOST,
    DB_USER,
    DB_PASSWORD,
    DB_PORT = 3306,
    DB_NAME
  } = process.env;

  if (!DB_HOST || !DB_USER || !DB_NAME) {
    throw new Error('Faltan variables DB_HOST, DB_USER o DB_NAME en .env');
  }

  const baseConfig = {
    host: DB_HOST,
    user: DB_USER,
    password: DB_PASSWORD,
    port: Number(DB_PORT),
    waitForConnections: true,
    connectionLimit: 10,
    queueLimit: 0,
    timezone: 'Z',
    charset: 'utf8mb4_unicode_ci',
    multipleStatements: true
  };

  const connection = await mysql.createConnection(baseConfig);
  await connection.query(`CREATE DATABASE IF NOT EXISTS \`${DB_NAME}\``);
  await connection.end();

  pool = mysql.createPool({
    ...baseConfig,
    database: DB_NAME
  });
  return pool;
}

/**
 * Devuelve el pool activo. Asegúrate de llamar antes a ensureSchema().
 */
export function getPool() {
  if (!pool) {
    throw new Error('La base de datos aún no está inicializada. Llama a ensureSchema() primero.');
  }
  return pool;
}

/**
 * Ejecuta migrations.sql completo (idempotente).
 */
export async function ensureSchema() {
  if (!ensurePromise) {
    ensurePromise = (async () => {
      const poolInstance = await createPoolIfNeeded();
      const sql = await fs.readFile(MIGRATIONS_PATH, 'utf8');
      await poolInstance.query(sql);
    })();
  }
  return ensurePromise;
}
