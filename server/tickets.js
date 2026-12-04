import { Router } from 'express';
import { PRIORITIES, STATUSES, ticketTextErrors } from '../shared/tickets.js';

const columns = 'id, title, description, priority, status, created_at AS "createdAt", updated_at AS "updatedAt"';
const editable = ['status', 'priority'];
const allowed = { status: STATUSES, priority: PRIORITIES };

function invalid(res, fields) {
  return res.status(400).json({ error: { message: 'Check the request fields and try again.', fields } });
}

function missing(res) {
  return res.status(404).json({ error: { message: 'Ticket not found.' } });
}

function positiveInteger(value, max) {
  if (typeof value !== 'string' || !/^[0-9]+$/.test(value)) return null;
  const number = Number(value);
  return Number.isSafeInteger(number) && number > 0 && number <= max ? number : null;
}

export function ticketRoutes(pool) {
  const router = Router();

  router.param('id', (req, res, next, value) => {
    req.ticketId = positiveInteger(value, 2147483647);
    if (!req.ticketId) return invalid(res, { id: 'Use a valid positive ticket ID.' });
    next();
  });

  router.post('/', async (req, res) => {
    const { title, description, status, priority } = req.body ?? {};
    const fields = ticketTextErrors({ title, description });
    for (const [key, value] of Object.entries({ status, priority })) {
      if (!allowed[key].includes(value)) fields[key] = 'Choose a valid option.';
    }
    if (Object.keys(fields).length) return invalid(res, fields);
    const { rows } = await pool.query(
      `INSERT INTO tickets (title, description, status, priority) VALUES ($1, $2, $3, $4)
        RETURNING ${columns}`,
      [title.trim(), description.trim(), status, priority],
    );
    res.status(201).location(`/api/tickets/${rows[0].id}`).json(rows[0]);
  });

  router.get('/', async (req, res) => {
    const { status, priority, search = '' } = req.query;
    const page = positiveInteger(req.query.page ?? '1', 2147483647);
    const limit = positiveInteger(req.query.limit ?? '10', 100);
    const fields = {};
    for (const [key, value] of Object.entries({ status, priority })) {
      if (value !== undefined && !allowed[key].includes(value)) fields[key] = 'Choose a valid option.';
    }
    if (typeof search !== 'string' || search.length > 120 || search.includes('\u0000')) {
      fields.search = 'Use plain text with at most 120 characters.';
    }
    if (!page) fields.page = 'Use a positive page number up to 2147483647.';
    if (!limit) fields.limit = 'Use a page size between 1 and 100.';
    if (Object.keys(fields).length) return invalid(res, fields);

    const values = [];
    const filters = [];
    if (status) filters.push(`status = $${values.push(status)}`);
    if (priority) filters.push(`priority = $${values.push(priority)}`);
    if (search.trim()) {
      const index = values.push(search.trim());
      filters.push(`(strpos(lower(title), lower($${index})) > 0 OR strpos(lower(description), lower($${index})) > 0)`);
    }
    const where = filters.length ? `WHERE ${filters.join(' AND ')}` : '';
    // One statement gives the rows and count from the same database snapshot.
    const { rows: [result] } = await pool.query(
      `SELECT (SELECT count(*)::integer FROM tickets ${where}) AS total,
        ARRAY(SELECT row_to_json(page_rows) FROM
          (SELECT ${columns} FROM tickets ${where}
           ORDER BY created_at DESC, id DESC LIMIT $${values.length + 1} OFFSET $${values.length + 2}) AS page_rows
        ) AS tickets`,
      [...values, limit, (page - 1) * limit],
    );
    res.json({ ...result, page, limit, totalPages: Math.ceil(result.total / limit) });
  });

  router.patch('/:id', async (req, res) => {
    const body = req.body;
    const keys = body && typeof body === 'object' ? Object.keys(body) : [];
    if (!keys.length || keys.some((key) => !editable.includes(key))) {
      return invalid(res, { body: 'Supply status, priority, or both.' });
    }
    const fields = {};
    for (const key of keys) {
      if (!allowed[key].includes(body[key])) fields[key] = 'Choose a valid option.';
    }
    if (Object.keys(fields).length) return invalid(res, fields);
    const assignments = keys.map((key, i) => `${key} = $${i + 1}`);
    const { rows } = await pool.query(
      `UPDATE tickets SET ${assignments.join(', ')}, updated_at = now()
       WHERE id = $${keys.length + 1} RETURNING ${columns}`,
      [...keys.map((key) => body[key]), req.ticketId],
    );
    if (!rows.length) return missing(res);
    res.json(rows[0]);
  });

  router.delete('/:id', async (req, res) => {
    const { rowCount } = await pool.query('DELETE FROM tickets WHERE id = $1', [req.ticketId]);
    if (!rowCount) return missing(res);
    res.status(204).end();
  });

  return router;
}
