// Deadlines are date-only values stored as UTC midnight, so format them in UTC
// to make sure every viewer sees the date that was entered.
export const formatDate = (iso) =>
  iso
    ? new Date(iso).toLocaleDateString('en-IN', {
        day: 'numeric', month: 'short', year: 'numeric', timeZone: 'UTC',
      })
    : '—';

export const formatDateTime = (iso) =>
  new Date(iso).toLocaleString('en-IN', {
    day: 'numeric', month: 'short', year: 'numeric', hour: '2-digit', minute: '2-digit',
  });

// "2026-12-25T00:00:00.000Z" -> "2026-12-25" (what <input type="date"> expects)
export const toInputDate = (iso) => (iso ? iso.slice(0, 10) : '');