import pg from 'pg';

const schema = `
  CREATE TABLE IF NOT EXISTS tickets (
    id integer GENERATED ALWAYS AS IDENTITY PRIMARY KEY,
    title varchar(120) NOT NULL CHECK (length(trim(title)) > 0),
    description varchar(2000) NOT NULL CHECK (length(trim(description)) > 0),
    priority text NOT NULL CHECK (priority IN ('Low', 'Medium', 'High')),
    status text NOT NULL CHECK (status IN ('Open', 'In-Progress', 'Resolved')),
    created_at timestamptz NOT NULL DEFAULT now(),
    updated_at timestamptz NOT NULL DEFAULT now()
  );
  CREATE INDEX IF NOT EXISTS tickets_newest_idx ON tickets (created_at DESC, id DESC);
  CREATE TABLE IF NOT EXISTS app_setup (key text PRIMARY KEY);
`;

const samples = [
  ['Unable to export billing report', 'The monthly billing report stays on “Preparing export” and never downloads.', 'High', 'Open'],
  ['Update account contact email', 'The customer changed their primary contact and needs invoices sent to the new address.', 'Low', 'Open'],
  ['Invite link expires immediately', 'New team members see an expired-link message right after opening their invitation.', 'Medium', 'In-Progress'],
  ['Duplicate invoice notification', 'Two confirmation emails arrived for the same payment. The customer was charged once.', 'Medium', 'Resolved'],
  ['Dashboard slow to load', 'The overview takes over ten seconds to display for a workspace with recent activity.', 'High', 'In-Progress'],
];

export function createPool(connectionString) {
  const pool = new pg.Pool({ connectionString, connectionTimeoutMillis: 8000, statement_timeout: 8000 });
  pool.on('error', (error) => console.error('Database connection error:', error.message));
  return pool;
}

export async function initializeDatabase(pool, seedDemo) {
  const client = await pool.connect();
  try {
    await client.query('BEGIN');
    await client.query('SELECT pg_advisory_xact_lock(10113001)');
    await client.query(schema);
    if (seedDemo) {
      const marker = await client.query(
        "INSERT INTO app_setup (key) VALUES ('demo-v1') ON CONFLICT DO NOTHING RETURNING key",
      );
      if (marker.rowCount) {
        for (const ticket of samples) {
          await client.query(
            'INSERT INTO tickets (title, description, priority, status) VALUES ($1, $2, $3, $4)',
            ticket,
          );
        }
      }
    }
    await client.query('COMMIT');
  } catch (error) {
    await client.query('ROLLBACK');
    throw error;
  } finally {
    client.release();
  }
}
