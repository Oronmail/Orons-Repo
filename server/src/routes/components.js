import { Router } from 'express';
import db from '../db.js';

const router = Router();

router.get('/', (req, res) => {
  res.json(db.prepare('SELECT * FROM components ORDER BY type, name').all());
});

router.post('/', (req, res) => {
  const { type, name, brand, model, installed_date, notes } = req.body;
  if (!type || !name) {
    return res.status(400).json({ error: 'type and name are required' });
  }
  const info = db
    .prepare(
      `INSERT INTO components (type, name, brand, model, installed_date, notes, created_at)
       VALUES (?, ?, ?, ?, ?, ?, ?)`
    )
    .run(type, name, brand ?? null, model ?? null, installed_date ?? null, notes ?? null, new Date().toISOString());
  res.status(201).json(db.prepare('SELECT * FROM components WHERE id = ?').get(info.lastInsertRowid));
});

router.put('/:id', (req, res) => {
  const existing = db.prepare('SELECT * FROM components WHERE id = ?').get(req.params.id);
  if (!existing) return res.status(404).json({ error: 'Not found' });
  const merged = { ...existing, ...req.body };
  db.prepare(
    `UPDATE components SET type=@type, name=@name, brand=@brand, model=@model,
       installed_date=@installed_date, notes=@notes WHERE id=@id`
  ).run({
    id: existing.id,
    type: merged.type,
    name: merged.name,
    brand: merged.brand ?? null,
    model: merged.model ?? null,
    installed_date: merged.installed_date ?? null,
    notes: merged.notes ?? null,
  });
  res.json(db.prepare('SELECT * FROM components WHERE id = ?').get(existing.id));
});

router.delete('/:id', (req, res) => {
  db.prepare('DELETE FROM components WHERE id = ?').run(req.params.id);
  res.status(204).end();
});

export default router;
