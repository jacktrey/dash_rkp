const fs = require('fs');
const path = require('path');
const pool = require('../db');

(async () => {
  try {
    const sqlPath = path.join(__dirname, '..', 'migrations', 'schema.sql');
    const sql = fs.readFileSync(sqlPath, 'utf8');

    // split by delimiter; some clients do not support multipleStatements safely
    // try to execute whole file first
    await pool.query(sql);

    console.log('Migrations executed successfully.');
    process.exit(0);
  } catch (err) {
    console.error('Migration failed:', err);
    process.exit(1);
  }
})();
