import { Router } from 'express';
import multer from 'multer';
import { randomUUID } from 'node:crypto';
import { writeFile } from 'node:fs/promises';
import { extname, join } from 'node:path';
import db, { uploadsDir } from '../db.js';
import { analyzeStrip, getAdvice } from '../claude.js';

const router = Router();
const upload = multer({
  storage: multer.memoryStorage(),
  limits: { fileSize: 15 * 1024 * 1024 }, // 15 MB
});

const SAMPLE_NUMERIC = [
  'free_chlorine',
  'ph',
  'total_alkalinity',
  'total_hardness',
  'cyanuric_acid',
  'bromine',
];

const num = (v) => (v === '' || v === null || v === undefined ? null : Number(v));

// POST /api/samples/analyze  -> upload a strip photo, return extracted readings
// (does not persist a sample; the client reviews before saving).
router.post('/analyze', upload.single('photo'), async (req, res, next) => {
  try {
    if (!req.file) return res.status(400).json({ error: 'A photo file is required' });

    // Analyze first; only keep the photo on success so failures don't orphan files.
    const readings = await analyzeStrip(req.file.buffer, req.file.mimetype || 'image/jpeg');

    const ext = extname(req.file.originalname || '').toLowerCase() || '.jpg';
    const filename = `${randomUUID()}${ext}`;
    await writeFile(join(uploadsDir, filename), req.file.buffer);

    res.json({ photo: filename, readings });
  } catch (err) {
    next(err);
  }
});

// GET /api/samples  -> history, newest first
router.get('/', (req, res) => {
  res.json(db.prepare('SELECT * FROM samples ORDER BY taken_at DESC, id DESC').all());
});

// POST /api/samples  -> persist a reviewed sample
router.post('/', (req, res) => {
  const b = req.body;
  const taken_at = b.taken_at || new Date().toISOString();
  const info = db
    .prepare(
      `INSERT INTO samples
        (taken_at, photo, free_chlorine, ph, total_alkalinity, total_hardness,
         cyanuric_acid, bromine, confidence, analysis_notes, advice, created_at)
       VALUES
        (@taken_at, @photo, @free_chlorine, @ph, @total_alkalinity, @total_hardness,
         @cyanuric_acid, @bromine, @confidence, @analysis_notes, @advice, @created_at)`
    )
    .run({
      taken_at,
      photo: b.photo ?? null,
      free_chlorine: num(b.free_chlorine),
      ph: num(b.ph),
      total_alkalinity: num(b.total_alkalinity),
      total_hardness: num(b.total_hardness),
      cyanuric_acid: num(b.cyanuric_acid),
      bromine: num(b.bromine),
      confidence: b.confidence ?? null,
      analysis_notes: b.analysis_notes ?? b.notes ?? null,
      advice: b.advice ?? null,
      created_at: new Date().toISOString(),
    });
  res.status(201).json(db.prepare('SELECT * FROM samples WHERE id = ?').get(info.lastInsertRowid));
});

router.get('/:id', (req, res) => {
  const sample = db.prepare('SELECT * FROM samples WHERE id = ?').get(req.params.id);
  if (!sample) return res.status(404).json({ error: 'Not found' });
  res.json(sample);
});

router.delete('/:id', (req, res) => {
  db.prepare('DELETE FROM samples WHERE id = ?').run(req.params.id);
  res.status(204).end();
});

// POST /api/samples/:id/advice  -> generate + store Claude treatment advice
router.post('/:id/advice', async (req, res, next) => {
  try {
    const sample = db.prepare('SELECT * FROM samples WHERE id = ?').get(req.params.id);
    if (!sample) return res.status(404).json({ error: 'Not found' });
    const pool = db.prepare('SELECT * FROM pool WHERE id = 1').get();
    const advice = await getAdvice(sample, pool);
    db.prepare('UPDATE samples SET advice = ? WHERE id = ?').run(advice, sample.id);
    res.json({ advice });
  } catch (err) {
    next(err);
  }
});

export { SAMPLE_NUMERIC };
export default router;
