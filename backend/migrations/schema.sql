-- Schema for dash_rkp monitoring application

CREATE TABLE IF NOT EXISTS entities (
  id INT AUTO_INCREMENT PRIMARY KEY,
  name VARCHAR(255) NOT NULL,
  government_type VARCHAR(100) NOT NULL,
  total_belanja DECIMAL(18,2) DEFAULT 0,
  belanja_pegawai DECIMAL(18,2) DEFAULT 0,
  belanja_non_pegawai DECIMAL(18,2) DEFAULT 0,
  aset_total DECIMAL(18,2) DEFAULT 0,
  skor_belanja INT DEFAULT 0,
  bobot_belanja INT DEFAULT 6,
  skor_aset INT DEFAULT 0,
  bobot_aset INT DEFAULT 4,
  skor_pemerintahan INT DEFAULT 0,
  bobot_pemerintahan INT DEFAULT 5,
  created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP
);

CREATE TABLE IF NOT EXISTS risk_assessments (
  id INT AUTO_INCREMENT PRIMARY KEY,
  entity_id INT NOT NULL,
  accessibility VARCHAR(50) NOT NULL,
  accessibility_score INT DEFAULT 0,
  accessibility_bobot INT DEFAULT 5,
  romm VARCHAR(50) NOT NULL,
  romm_score INT DEFAULT 0,
  romm_bobot INT DEFAULT 10,
  total_score INT DEFAULT 0,
  category VARCHAR(100) DEFAULT '',
  man_min INT DEFAULT 0,
  man_max INT DEFAULT 0,
  days_min INT DEFAULT 0,
  days_max INT DEFAULT 0,
  mandays_min INT GENERATED ALWAYS AS (man_min * days_min) STORED,
  mandays_max INT GENERATED ALWAYS AS (man_max * days_max) STORED,
  created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
  FOREIGN KEY (entity_id) REFERENCES entities(id) ON DELETE CASCADE
);

CREATE TABLE IF NOT EXISTS activities (
  id INT AUTO_INCREMENT PRIMARY KEY,
  entity_id INT NOT NULL,
  phase VARCHAR(100) NOT NULL,
  output_code VARCHAR(50) DEFAULT '',
  component_code VARCHAR(50) DEFAULT '',
  account_code VARCHAR(50) DEFAULT '',
  account_name VARCHAR(255) DEFAULT '',
  description TEXT,
  unit VARCHAR(50) DEFAULT '',
  volume DECIMAL(10,2) DEFAULT 0,
  frequency DECIMAL(10,2) DEFAULT 0,
  rate DECIMAL(18,2) DEFAULT 0,
  amount DECIMAL(18,2) DEFAULT 0,
  created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
  FOREIGN KEY (entity_id) REFERENCES entities(id) ON DELETE CASCADE
);
