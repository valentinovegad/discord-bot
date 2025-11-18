import 'dotenv/config';
import { ensureSchema, getPool } from '../db.js';

async function main() {
  try {
    await ensureSchema();
    await getPool().query('SELECT 1');
    console.log('✅ migrations.sql ejecutado y conexión verificada.');
    process.exit(0);
  } catch (err) {
    console.error('❌ Error ejecutando migrations:', err);
    process.exit(1);
  }
}

main();
