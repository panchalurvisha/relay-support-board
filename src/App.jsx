import { useEffect, useState } from 'react';
import {
  ArrowLeft, ArrowRight, Check, ChevronLeft, ChevronRight, Circle, CircleCheck,
  CircleDashed, Headset, Inbox, LoaderCircle, Plus, Search, Trash2,
} from 'lucide-react';
import { PRIORITIES, STATUSES } from '../shared/tickets.js';
import { request } from './api.js';
import TicketForm from './TicketForm.jsx';

const PAGE_SIZE = 6;
const noFilters = { search: '', status: '', priority: '', page: 1 };
const statusIcon = { Open: Circle, 'In-Progress': CircleDashed, Resolved: CircleCheck };
const statusClass = { Open: 'open', 'In-Progress': 'progress', Resolved: 'resolved' };
const nextStatus = { Open: 'In-Progress', 'In-Progress': 'Resolved', Resolved: 'Open' };

function TicketCard({ ticket, busy, onChange }) {
  const StatusIcon = statusIcon[ticket.status];
  const next = nextStatus[ticket.status];

  function remove() {
    if (window.confirm(`Delete ticket #${ticket.id}? This cannot be undone.`)) {
      onChange(ticket, 'DELETE');
    }
  }

  return (
    <li className="ticket">
      <div className="ticket-top">
        <span className="ticket-id">#{String(ticket.id).padStart(3, '0')}</span>
        <span className={`status-badge ${statusClass[ticket.status]}`}>
          <StatusIcon size={13} aria-hidden="true" /> {ticket.status === 'In-Progress' ? 'In progress' : ticket.status}
        </span>
      </div>
      <h3>{ticket.title}</h3>
      <p className="ticket-description">{ticket.description}</p>
      <div className="ticket-actions">
        <label className={`priority-control ${ticket.priority.toLowerCase()}`}>
          <span className="priority-dot" aria-hidden="true" />
          <select aria-label={`Priority for ticket #${ticket.id}`} value={ticket.priority} disabled={busy}
            onChange={(event) => onChange(ticket, 'PATCH', { priority: event.target.value })}>
            {PRIORITIES.map((priority) => <option key={priority}>{priority}</option>)}
          </select>
        </label>
        <div className="ticket-buttons">
          <button type="button" className="button ticket-status" disabled={busy} onClick={() => onChange(ticket, 'PATCH', { status: next })}>
            {busy ? <LoaderCircle className="spin" size={15} aria-hidden="true" /> : next === 'Resolved' ? <Check size={15} aria-hidden="true" /> : <ArrowRight size={15} aria-hidden="true" />}
            {next === 'In-Progress' ? 'Start progress' : next === 'Resolved' ? 'Resolve' : 'Reopen'}
          </button>
          <button type="button" className="button icon-button delete" disabled={busy} onClick={remove}
            aria-label={`Delete ticket #${ticket.id}`} title="Delete ticket">
            <Trash2 size={16} aria-hidden="true" />
          </button>
        </div>
      </div>
    </li>
  );
}

export default function App() {
  const [query, setQuery] = useState(noFilters);
  const [result, setResult] = useState(null);
  const [loading, setLoading] = useState(true);
  const [listError, setListError] = useState('');
  const [actionError, setActionError] = useState('');
  const [notice, setNotice] = useState('');
  const [busyId, setBusyId] = useState(null);
  const [revision, setRevision] = useState(0);
  const { search, status, priority, page } = query;
  const filtered = Boolean(search || status || priority);

  useEffect(() => {
    const controller = new AbortController();
    const params = new URLSearchParams({ page, limit: PAGE_SIZE });
    if (status) params.set('status', status);
    if (priority) params.set('priority', priority);
    if (search.trim()) params.set('search', search.trim());

    setLoading(true);
    setListError('');
    const timer = setTimeout(async () => {
      try {
        const data = await request(`?${params}`, { signal: controller.signal });
        if (controller.signal.aborted) return;
        const lastPage = Math.max(1, data.totalPages);
        if (page > lastPage) {
          setQuery((current) => ({ ...current, page: lastPage }));
          return;
        }
        setResult(data);
      } catch (error) {
        if (!controller.signal.aborted) setListError(error.message);
      }
      if (!controller.signal.aborted) setLoading(false);
    }, 180);

    return () => {
      clearTimeout(timer);
      controller.abort();
    };
  }, [search, status, priority, page, revision]);

  function filter(name, value) {
    setQuery((current) => ({ ...current, [name]: value, page: 1 }));
  }

  function created(ticket) {
    setQuery(noFilters);
    setActionError('');
    setNotice(`Ticket #${ticket.id} created.`);
    setRevision((current) => current + 1);
  }

  async function change(ticket, method, body) {
    setBusyId(ticket.id);
    setActionError('');
    setNotice('');
    try {
      await request(`/${ticket.id}`, { method, body });
      setNotice(`Ticket #${ticket.id} ${method === 'DELETE' ? 'deleted' : 'updated'}.`);
      setRevision((current) => current + 1);
    } catch (error) {
      setActionError(error.message);
      setRevision((current) => current + 1);
    } finally {
      setBusyId(null);
    }
  }

  return (
    <div className="layout">
      <aside className="sidebar">
        <div className="brand"><span className="brand-mark"><Headset size={22} aria-hidden="true" /></span>Relay</div>
        <nav aria-label="Ticket views">
          <button type="button" aria-pressed={status === ''} onClick={() => filter('status', '')}>
            <Inbox size={18} aria-hidden="true" /> All tickets
          </button>
          {STATUSES.map((value) => {
            const Icon = statusIcon[value];
            return <button key={value} type="button" aria-pressed={status === value} onClick={() => filter('status', value)}>
              <Icon size={17} aria-hidden="true" /> {value === 'In-Progress' ? 'In progress' : value}
            </button>;
          })}
        </nav>
      </aside>

      <main>
        <header className="page-header">
          <div><h1>Support tickets</h1><p>Track customer issues from first report to resolution.</p></div>
          <a href="#new-ticket" className="button primary mobile-create"><Plus size={17} aria-hidden="true" /> New ticket</a>
        </header>
        <div className="workspace">
          <section className="board" aria-labelledby="ticket-list">
            <div className="board-header">
              <h2 id="ticket-list">Ticket queue</h2>
              {!loading && !listError && result && <span className="count">{result.total} {result.total === 1 ? 'ticket' : 'tickets'}</span>}
            </div>
            <div className="filters">
              <label className="search">
                <Search size={17} aria-hidden="true" />
                <input type="search" aria-label="Search tickets" value={search} maxLength={120}
                  onChange={(event) => filter('search', event.target.value)} placeholder="Search tickets…" />
              </label>
              <select aria-label="Filter by status" value={status} onChange={(event) => filter('status', event.target.value)}>
                <option value="">All statuses</option>
                {STATUSES.map((value) => <option key={value} value={value}>{value === 'In-Progress' ? 'In progress' : value}</option>)}
              </select>
              <select aria-label="Filter by priority" value={priority} onChange={(event) => filter('priority', event.target.value)}>
                <option value="">All priorities</option>
                {PRIORITIES.map((value) => <option key={value}>{value}</option>)}
              </select>
            </div>
            {filtered && <button type="button" className="clear" onClick={() => setQuery(noFilters)}>Clear filters</button>}
            {notice && <p className="feedback success" role="status"><Check size={16} aria-hidden="true" /> {notice}</p>}
            {actionError && <p className="feedback error" role="alert">{actionError}</p>}
            {loading ? (
              <div className="placeholder" role="status"><LoaderCircle className="spin" size={25} aria-hidden="true" /> Loading tickets…</div>
            ) : listError ? (
              <div className="placeholder">
                <p role="alert">{listError}</p>
                <button type="button" className="button secondary" onClick={() => setRevision((current) => current + 1)}>Try again</button>
              </div>
            ) : result?.tickets.length ? (
              <>
                <ul className="ticket-list">
                  {result.tickets.map((ticket) => <TicketCard key={ticket.id} ticket={ticket}
                    busy={busyId !== null} onChange={change} />)}
                </ul>
                {result.totalPages > 1 && (
                  <nav className="pagination" aria-label="Ticket pages">
                    <button type="button" className="button secondary" aria-label="Previous page" disabled={page <= 1}
                      onClick={() => setQuery({ ...query, page: page - 1 })}><ChevronLeft size={18} aria-hidden="true" /></button>
                    <span>Page {page} of {result.totalPages}</span>
                    <button type="button" className="button secondary" aria-label="Next page" disabled={page >= result.totalPages}
                      onClick={() => setQuery({ ...query, page: page + 1 })}><ChevronRight size={18} aria-hidden="true" /></button>
                  </nav>
                )}
              </>
            ) : (
              <div className="placeholder">
                <Inbox size={27} aria-hidden="true" />
                <strong>{filtered ? 'No tickets match these filters.' : 'No tickets yet.'}</strong>
                {filtered ? <button type="button" className="button secondary" onClick={() => setQuery(noFilters)}>
                  <ArrowLeft size={16} aria-hidden="true" /> Clear filters
                </button> : <p>Create a ticket to start the queue.</p>}
              </div>
            )}
          </section>

          <TicketForm onCreated={created} />
        </div>
      </main>
    </div>
  );
}
