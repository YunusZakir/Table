import express from 'express';
import { nanoid } from 'nanoid';
import { authRequired } from '../middleware/auth.js';
import { getDb } from '../lib/db.js';

const router = express.Router();

// Get all tables for the logged-in user (summary)
router.get('/', authRequired, (req, res) => {
  const db = getDb();
  const tables = db.data.tables
    .filter(t => t.userId === req.user.id)
    .map(({ id, name, rows, cols, updatedAt }) => ({ id, name, rows, cols, updatedAt }));
  res.json({ tables });
});

// Create a new table
router.post('/', authRequired, async (req, res) => {
  const { name = 'Untitled', rows = 0, cols = 0, cells = {} } = req.body || {};
  const db = getDb();
  const now = new Date().toISOString();
  const table = { id: nanoid(), userId: req.user.id, name, rows, cols, cells, createdAt: now, updatedAt: now };
  db.data.tables.push(table);
  await db.write();
  res.status(201).json({ table });
});

// Get a table by id (full)
router.get('/:id', authRequired, (req, res) => {
  const db = getDb();
  const table = db.data.tables.find(t => t.id === req.params.id && t.userId === req.user.id);
  if (!table) return res.status(404).json({ error: 'Table not found' });
  res.json({ table });
});

// Update table
router.put('/:id', authRequired, async (req, res) => {
  const { name, rows, cols, cells } = req.body || {};
  const db = getDb();
  const table = db.data.tables.find(t => t.id === req.params.id && t.userId === req.user.id);
  if (!table) return res.status(404).json({ error: 'Table not found' });
  if (typeof name === 'string') table.name = name;
  if (Number.isInteger(rows)) table.rows = rows;
  if (Number.isInteger(cols)) table.cols = cols;
  if (cells && typeof cells === 'object') table.cells = cells;
  table.updatedAt = new Date().toISOString();
  await db.write();
  res.json({ table });
});

// Delete table
router.delete('/:id', authRequired, async (req, res) => {
  const db = getDb();
  const idx = db.data.tables.findIndex(t => t.id === req.params.id && t.userId === req.user.id);
  if (idx === -1) return res.status(404).json({ error: 'Table not found' });
  const [deleted] = db.data.tables.splice(idx, 1);
  await db.write();
  res.json({ ok: true, id: deleted.id });
});

export default router;
