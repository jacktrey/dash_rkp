const express = require('express');
const pool = require('../db');
const router = express.Router();

router.get('/', async (req, res) => {
  try {
    const [rows] = await pool.query('SELECT * FROM activities ORDER BY id');
    res.json(rows);
  } catch (error) {
    console.error(error);
    res.status(500).json({ error: 'Failed to fetch activities' });
  }
});

router.post('/', async (req, res) => {
  const {
    entity_id,
    phase,
    output_code,
    component_code,
    account_code,
    description,
    unit,
    volume,
    frequency,
    rate,
    amount,
    category
  } = req.body;

  try {
    const [result] = await pool.query(
      `INSERT INTO activities
        (entity_id, phase, output_code, component_code, account_code, description, unit, volume, frequency, rate, amount, category)
      VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)`,
      [entity_id, phase, output_code, component_code, account_code, description, unit, volume, frequency, rate, amount, category]
    );

    const [rows] = await pool.query('SELECT * FROM activities WHERE id = ?', [result.insertId]);
    res.status(201).json(rows[0]);
  } catch (error) {
    console.error(error);
    res.status(500).json({ error: 'Failed to create activity' });
  }
});

module.exports = router;
