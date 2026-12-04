import { useState } from 'react';
import { LoaderCircle, Plus } from 'lucide-react';
import { DESCRIPTION_LIMIT, PRIORITIES, STATUSES, TITLE_LIMIT, ticketTextErrors } from '../shared/tickets.js';
import { request } from './api.js';

const initial = { title: '', description: '', priority: 'Medium', status: 'Open' };

export default function TicketForm({ onCreated }) {
  const [draft, setDraft] = useState(initial);
  const [fields, setFields] = useState({});
  const [failure, setFailure] = useState('');
  const [pending, setPending] = useState(false);

  function field(name) {
    return {
      id: name,
      name,
      value: draft[name],
      onChange: (event) => {
        setDraft({ ...draft, [name]: event.target.value });
        if (fields[name]) setFields({ ...fields, [name]: undefined });
      },
      'aria-invalid': Boolean(fields[name]),
      'aria-describedby': fields[name] ? `${name}-error` : undefined,
    };
  }

  function fieldError(name) {
    return fields[name] && <span className="field-error" id={`${name}-error`} role="alert">{fields[name]}</span>;
  }

  async function submit(event) {
    event.preventDefault();
    setFailure('');
    const errors = ticketTextErrors(draft);
    setFields(errors);
    if (Object.keys(errors).length) {
      event.currentTarget.elements.namedItem(Object.keys(errors)[0]).focus();
      return;
    }
    setPending(true);
    try {
      const ticket = await request('', { method: 'POST', body: draft });
      setDraft(initial);
      onCreated(ticket);
    } catch (error) {
      setFields(error.fields ?? {});
      setFailure(error.message);
    } finally {
      setPending(false);
    }
  }

  return (
    <section className="compose-panel" aria-labelledby="new-ticket">
      <div className="compose-heading">
        <span className="compose-icon"><Plus size={18} aria-hidden="true" /></span>
        <div><h2 id="new-ticket">New ticket</h2><p>Log a customer issue.</p></div>
      </div>
      <form onSubmit={submit} noValidate>
        <fieldset disabled={pending}>
          <div className="form-field">
            <label htmlFor="title">Title</label>
            <input {...field('title')} maxLength={TITLE_LIMIT} placeholder="e.g. Unable to sign in" required />
            {fieldError('title')}
          </div>
          <div className="form-field">
            <label htmlFor="description">Description</label>
            <textarea {...field('description')} maxLength={DESCRIPTION_LIMIT} rows={5} placeholder="What happened and who is affected?" required />
            {fieldError('description')}
          </div>
          <div className="form-options">
            <div className="form-field">
              <label htmlFor="priority">Priority</label>
              <select {...field('priority')}>{PRIORITIES.map((value) => <option key={value}>{value}</option>)}</select>
              {fieldError('priority')}
            </div>
            <div className="form-field">
              <label htmlFor="status">Status</label>
              <select {...field('status')}>{STATUSES.map((value) => <option key={value}>{value}</option>)}</select>
              {fieldError('status')}
            </div>
          </div>
          {failure && <p className="field-error" role="alert">{failure}</p>}
          <button className="button primary" type="submit">
            {pending ? <LoaderCircle className="spin" size={17} aria-hidden="true" /> : <Plus size={17} aria-hidden="true" />}
            {pending ? 'Creating…' : 'Create ticket'}
          </button>
        </fieldset>
      </form>
    </section>
  );
}
