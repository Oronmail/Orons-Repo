import 'dotenv/config';
import express from 'express';
import cors from 'cors';
import { existsSync } from 'node:fs';
import { fileURLToPath } from 'node:url';
import { dirname, join } from 'node:path';
import { uploadsDir } from './db.js';
import poolRoutes from './routes/pool.js';
import componentRoutes from './routes/components.js';
import sampleRoutes from './routes/samples.js';

const here = dirname(fileURLToPath(import.meta.url));
const app = express();
const PORT = process.env.PORT || 3001;

app.use(cors());
app.use(express.json({ limit: '2mb' }));

// Serve uploaded strip photos.
app.use('/uploads', express.static(uploadsDir));

// Health + key-status (the client uses this to warn if no key is configured).
app.get('/api/health', (req, res) => {
  res.json({ ok: true, claudeConfigured: Boolean(process.env.ANTHROPIC_API_KEY) });
});

app.use('/api/pool', poolRoutes);
app.use('/api/components', componentRoutes);
app.use('/api/samples', sampleRoutes);

// In production, serve the built client.
const clientDist = join(here, '..', '..', 'client', 'dist');
if (existsSync(clientDist)) {
  app.use(express.static(clientDist));
  app.get(/^\/(?!api|uploads).*/, (req, res) => {
    res.sendFile(join(clientDist, 'index.html'));
  });
}

// Central error handler.
app.use((err, req, res, next) => {
  console.error(err);
  const status = err.status || 500;
  res.status(status).json({ error: err.message || 'Server error' });
});

app.listen(PORT, () => {
  console.log(`Pool maintenance API listening on http://localhost:${PORT}`);
  if (!process.env.ANTHROPIC_API_KEY) {
    console.warn('⚠  ANTHROPIC_API_KEY not set — strip analysis and advice will be disabled.');
  }
});
