import { useState } from 'react';
import { STATUSES } from '../constants/statuses';
import { toInputDate } from '../utils/format';

export default function ApplicationForm({ initial, onSubmit, submitLabel, error, submitting }) {
  const isEdit = Boolean(initial);
  const [form, setForm] = useState({
    company: initial?.company ?? '',
    role: initial?.role ?? '',
    link: initial?.link ?? '',
    status: initial?.status ?? 'applied',
    deadline: toInputDate(initial?.deadline),
    notes: initial?.notes ?? '',
  });

  const onChange = (e) => setForm({ ...form, [e.target.name]: e.target.value });

  const handleSubmit = (e) => {
    e.preventDefault();
    const payload = {
      company: form.company,
      role: form.role,
      link: form.link,
      deadline: form.deadline || null, // empty date input -> null (clears it)
      notes: form.notes,
    };
    // Status is only set on create. Later changes go through the status endpoint
    // so the history timeline stays correct.
    if (!isEdit) payload.status = form.status;
    onSubmit(payload);
  };

  return (
    <form className="card" onSubmit={handleSubmit}>
      {error && <p className="error">{error}</p>}
      <label className="field">
        Company *
        <input name="company" value={form.company} onChange={onChange} required maxLength={100} />
      </label>
      <label className="field">
        Role *
        <input name="role" value={form.role} onChange={onChange} required maxLength={100} />
      </label>
      <label className="field">
        Link (job posting)
        <input name="link" type="url" value={form.link} onChange={onChange} placeholder="https://" />
      </label>
      {!isEdit && (
        <label className="field">
          Status
          <select name="status" value={form.status} onChange={onChange}>
            {STATUSES.map((s) => (
              <option key={s.value} value={s.value}>{s.label}</option>
            ))}
          </select>
        </label>
      )}
      <label className="field">
        Deadline
        <input name="deadline" type="date" value={form.deadline} onChange={onChange} />
      </label>
      <label className="field">
        Notes
        <textarea name="notes" rows={4} value={form.notes} onChange={onChange} maxLength={2000} />
      </label>
      <button className="btn" disabled={submitting}>
        {submitting ? 'Saving…' : submitLabel}
      </button>
    </form>
  );
}