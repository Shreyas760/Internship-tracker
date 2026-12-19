import { useEffect, useState } from 'react';
import { Link, useNavigate, useParams } from 'react-router-dom';
import { changeStatus, deleteApplication, getApplication } from '../api/applications';
import { getErrorMessage } from '../api/client';
import { STATUSES, statusLabel } from '../constants/statuses';
import StatusBadge from '../components/StatusBadge';
import { formatDate, formatDateTime } from '../utils/format';

export default function ApplicationDetail() {
  const { id } = useParams();
  const navigate = useNavigate();
  const [app, setApp] = useState(null);
  const [loadError, setLoadError] = useState('');
  const [newStatus, setNewStatus] = useState('');
  const [note, setNote] = useState('');
  const [statusError, setStatusError] = useState('');
  const [saving, setSaving] = useState(false);

  useEffect(() => {
    getApplication(id).then(setApp).catch((err) => setLoadError(getErrorMessage(err)));
  }, [id]);

  const handleStatusChange = async (e) => {
    e.preventDefault();
    setStatusError('');
    setSaving(true);
    try {
      const updated = await changeStatus(id, { status: newStatus, note: note || undefined });
      setApp(updated); // the response includes the new history entry
      setNewStatus('');
      setNote('');
    } catch (err) {
      setStatusError(getErrorMessage(err));
    } finally {
      setSaving(false);
    }
  };

  const handleDelete = async () => {
    if (!window.confirm(`Delete the application to ${app.company}? This cannot be undone.`)) return;
    try {
      await deleteApplication(id);
      navigate('/applications');
    } catch (err) {
      setStatusError(getErrorMessage(err));
    }
  };

  if (loadError) return <p className="error">{loadError} <Link to="/applications">Back to list</Link></p>;
  if (!app) return <p className="muted">Loading…</p>;

  const otherStatuses = STATUSES.filter((s) => s.value !== app.status);

  return (
    <>
      <div className="page-header">
        <h1>{app.company}</h1>
        <div className="actions">
          <Link to={`/applications/${id}/edit`} className="btn btn-secondary">Edit</Link>
          <button className="btn btn-danger" onClick={handleDelete}>Delete</button>
        </div>
      </div>

      <div className="card">
        <p><strong>{app.role}</strong> <StatusBadge status={app.status} /></p>
        <p className="muted">Deadline: {formatDate(app.deadline)}</p>
        {app.link && (
          <p><a href={app.link} target="_blank" rel="noopener noreferrer">Job posting ↗</a></p>
        )}
        {app.notes && <p className="notes">{app.notes}</p>}
      </div>

      <div className="two-col">
        <form className="card" onSubmit={handleStatusChange}>
          <h2>Update status</h2>
          {statusError && <p className="error">{statusError}</p>}
          <label className="field">
            New status
            <select value={newStatus} onChange={(e) => setNewStatus(e.target.value)} required>
              <option value="">Select…</option>
              {otherStatuses.map((s) => (
                <option key={s.value} value={s.value}>{s.label}</option>
              ))}
            </select>
          </label>
          <label className="field">
            Note (optional)
            <input value={note} onChange={(e) => setNote(e.target.value)} maxLength={300} />
          </label>
          <button className="btn" disabled={!newStatus || saving}>
            {saving ? 'Saving…' : 'Update status'}
          </button>
        </form>

        <div className="card">
          <h2>History</h2>
          <ul className="timeline">
            {[...app.statusHistory].reverse().map((h, i) => (
              <li key={i}>
                <strong>{statusLabel(h.status)}</strong>
                <span className="muted">{formatDateTime(h.changedAt)}</span>
                {h.note && <span className="notes">{h.note}</span>}
              </li>
            ))}
          </ul>
        </div>
      </div>
    </>
  );
}