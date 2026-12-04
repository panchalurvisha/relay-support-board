import express from 'express';
import { fileURLToPath } from 'node:url';
import { createPool, initializeDatabase } from './db.js';
import { ticketRoutes } from './tickets.js';

const { DATABASE_URL, SEED_DEMO, PORT = '3000' } = process.env;
if (!DATABASE_URL) {
  console.error('Set DATABASE_URL before starting Relay. See .env.example.');
  process.exit(1);
}

const pool = createPool(DATABASE_URL);
const app = express();
app.disable('x-powered-by');
app.use('/api', express.json({ limit: '32kb' }));
app.use('/api', (_req, res, next) => {
  res.set('Cache-Control', 'no-store');
  next();
});
app.get('/api/health', async (_req, res) => {
  try {
    await pool.query('SELECT 1');
    res.json({ status: 'ok' });
  } catch {
    res.status(503).json({ error: { message: 'Database unavailable.' } });
  }
});
app.use('/api/tickets', ticketRoutes(pool));
app.use('/api', (_req, res) => {
  res.status(404).json({ error: { message: 'API route not found.' } });
});
app.use(express.static(fileURLToPath(new URL('../dist/', import.meta.url))));
app.use((error, _req, res, _next) => {
  if (error.type === 'entity.parse.failed') {
    return res.status(400).json({ error: { message: 'Send valid JSON.' } });
  }
  if (error.type === 'entity.too.large') {
    return res.status(413).json({ error: { message: 'Request body is too large.' } });
  }
  if (error.status >= 400 && error.status < 500) {
    return res.status(error.status).json({ error: { message: 'Invalid request.' } });
  }
  console.error(error);
  res.status(500).json({ error: { message: 'Something went wrong. Please try again.' } });
});

try {
  await initializeDatabase(pool, SEED_DEMO === 'true');
} catch (error) {
  console.error('Database setup failed:', error.message);
  await pool.end();
  process.exit(1);
}

const server = app.listen(Number(PORT), '0.0.0.0', () => {
  console.log(`Relay API listening on port ${PORT}`);
});

function shutdown() {
  server.close(async () => {
    await pool.end();
  });
}
process.once('SIGTERM', shutdown);
process.once('SIGINT', shutdown);
