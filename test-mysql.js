// test-mysql.js
import { getPool, ensureSchema } from './db.js';

try {
  await ensureSchema();
  const [rows] = await getPool().execute('SELECT COUNT(*) AS total FROM dni');
  console.log('✅ Conexión OK. Registros en dni:', rows[0].total);
  process.exit(0);
} catch (e) {
  console.error('❌ Error conectando a MySQL:', e);
  process.exit(1);
}