const pool = require('./db');
pool.query(`
  CREATE TABLE IF NOT EXISTS activities (
    id INT AUTO_INCREMENT PRIMARY KEY,
    entity_id INT,
    phase VARCHAR(100),
    output_code VARCHAR(100),
    component_code VARCHAR(100),
    account_code VARCHAR(100),
    description TEXT,
    unit VARCHAR(50),
    volume DECIMAL(15,2) DEFAULT 0,
    frequency INT DEFAULT 0,
    rate DECIMAL(15,2) DEFAULT 0,
    amount DECIMAL(20,2) DEFAULT 0,
    category VARCHAR(50),
    created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP
  )
`).then(() => { console.log('✓ activities table created'); process.exit(0); })
  .catch(e => { console.error(e.message); process.exit(1); });
