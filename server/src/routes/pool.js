import { Router } from 'express';
import db from '../db.js';

const router = Router();

const FIELDS = [
  'name',
  'volume_liters',
  'surface_type',
  'length_m',
  'width_m',
  'avg_depth_m',
  'sanitizer_type',
  'location',
  'notes',
];

router.get('/', (req, res) => {
  const pool = db.prepare('SELECT * FROM pool WHERE id = 1').get();
  res.json(pool);
});

router.put('/', (req, res) => {
  const current = db.prepare('SELECT * FROM pool WHERE id = 1').get();
  const next = {};
  for (const f of FIELDS) {
    next[f] = req.body[f] !== undefined ? req.body[f] : current[f];
  }
  db.prepare(
    `UPDATE pool SET
       name = @name, volume_liters = @volume_liters, surface_type = @surface_type,
       length_m = @length_m, width_m = @width_m, avg_depth_m = @avg_depth_m,
       sanitizer_type = @sanitizer_type, location = @location, notes = @notes,
       updated_at = @updated_at
     WHERE id = 1`
  ).run({ ...next, updated_at: new Date().toISOString() });
  res.json(db.prepare('SELECT * FROM pool WHERE id = 1').get());
});

export default router;
