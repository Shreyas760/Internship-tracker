import { useEffect, useState } from 'react';
import { Link, useSearchParams } from 'react-router-dom';
import { listApplications } from '../api/applications';
import { getErrorMessage } from '../api/client';
import { ACTIVE_STATUSES, STATUSES } from '../constants/statuses';
import StatusBadge from '../components/StatusBadge';
import Pagination from '../components/Pagination';
import useDebounce from '../hooks/useDebounce';
import { formatDate } from '../utils/format';

const isOverdue = (a) =>
  a.deadline && ACTIVE_STATUSES.includes(a.status) && new Date(a.deadline) < new Date();

export default function Applications() {
  const [searchParams] = useSearchParams(); // lets dashboard cards link to ?status=oa
  const [status, setStatus] = useState(searchParams.get('status') || '');
  const [q, setQ] = useState('');
  const [page, setPage] = useState(1);
  const [result, setResult] = useState({ data: [], total: 0, totalPages: 1 });
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');

  const debouncedQ = useDebounce(q);

  useEffect(() => {
    let cancelled = false; // ignore responses from outdated requests
    setLoading(true);
    setError('');
    listApplications({
      page,
      limit: 10,
      status: status || undefined,
      q: debouncedQ || undefined,
    })
      .then((res) => { if (!cancelled) setResult(res); })
      .catch((err) => { if (!cancelled) setError(getErrorMessage(err)); })
      .finally(() => { if (!cancelled) setLoading(false); });
    return () => { cancelled = true; };
  }, [page, status, debouncedQ]);

  const hasFilters = Boolean(status || q);

  return (
    <>
      <div className="page-header">
        <h1>Applications</h1>
        <Link to="/applications/new" className="btn">+ Add application</Link>
      </div>

      <div className="filters">
        <input
          placeholder="Search company or role…"
          value={q}
          onChange={(e) => { setQ(e.target.value); setPage(1); }}
        />
        <select value={status} onChange={(e) => { setStatus(e.target.value); setPage(1); }}>
          <option value="">All statuses</option>
          {STATUSES.map((s) => (
            <option key={s.value} value={s.value}>{s.label}</option>
          ))}
        </select>
        {hasFilters && (
          <button className="btn btn-secondary" onClick={() => { setQ(''); setStatus(''); setPage(1); }}>
            Clear
          </button>
        )}
      </div>

      {error && <p className="error">{error}</p>}

      <div className="card table-wrap">
        {loading ? (
          <p className="muted">Loading…</p>
        ) : result.data.length === 0 ? (
          <p className="muted">
            {hasFilters ? 'No applications match your filters.' : 'No applications yet. Add your first one!'}
          </p>
        ) : (
          <table>
            <thead>
              <tr><th>Company</th><th>Role</th><th>Status</th><th>Deadline</th></tr>
            </thead>
            <tbody>
              {result.data.map((a) => (
                <tr key={a._id}>
                  <td><Link to={`/applications/${a._id}`}>{a.company}</Link></td>
                  <td>{a.role}</td>
                  <td><StatusBadge status={a.status} /></td>
                  <td className={isOverdue(a) ? 'danger-text' : ''}>
                    {formatDate(a.deadline)}{isOverdue(a) && ' (overdue)'}
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        )}
      </div>

      <p className="muted">{result.total} total</p>
      <Pagination page={page} totalPages={result.totalPages} onChange={setPage} />
    </>
  );
}