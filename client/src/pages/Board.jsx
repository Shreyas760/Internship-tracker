import { useEffect, useState } from 'react';
import {
  DndContext,
  PointerSensor,
  useDraggable,
  useDroppable,
  useSensor,
  useSensors,
} from '@dnd-kit/core';
import { Link } from 'react-router-dom';
import { changeStatus, listApplications } from '../api/applications';
import { getErrorMessage } from '../api/client';
import StatusBadge from '../components/StatusBadge';
import { STATUSES } from '../constants/statuses';
import { formatDate } from '../utils/format';

function BoardCard({ application, disabled }) {
  const { attributes, listeners, setNodeRef, transform, isDragging } = useDraggable({
    id: application._id,
    data: { status: application.status },
    disabled,
  });

  return (
    <article
      ref={setNodeRef}
      className={`board-card${isDragging ? ' is-dragging' : ''}`}
      style={{
        transform: transform
          ? `translate3d(${transform.x}px, ${transform.y}px, 0)`
          : undefined,
      }}
      {...attributes}
      {...listeners}
      aria-label={`${application.company}, ${application.role}`}
    >
      <Link to={`/applications/${application._id}`} className="board-company">
        {application.company}
      </Link>
      <span>{application.role}</span>
      <span className="muted">Deadline: {formatDate(application.deadline)}</span>
      <StatusBadge status={application.status} />
    </article>
  );
}

function BoardColumn({ status, applications, pendingIds }) {
  const { setNodeRef, isOver } = useDroppable({ id: status.value });

  return (
    <section
      ref={setNodeRef}
      className={`board-column${isOver ? ' is-over' : ''}`}
      aria-label={`${status.label}, ${applications.length} applications`}
    >
      <header className="board-column-header">
        <h2>{status.label}</h2>
        <span className="board-count">{applications.length}</span>
      </header>
      <div className="board-column-cards">
        {applications.length === 0 ? (
          <p className="muted board-column-empty">No applications</p>
        ) : applications.map((application) => (
          <BoardCard
            key={application._id}
            application={application}
            disabled={pendingIds.has(application._id)}
          />
        ))}
      </div>
    </section>
  );
}

export default function Board() {
  const [applications, setApplications] = useState([]);
  const [total, setTotal] = useState(0);
  const [loading, setLoading] = useState(true);
  const [loadError, setLoadError] = useState('');
  const [updateError, setUpdateError] = useState('');
  const [pendingIds, setPendingIds] = useState(() => new Set());
  const sensors = useSensors(useSensor(PointerSensor, {
    activationConstraint: { distance: 8 },
  }));

  useEffect(() => {
    let cancelled = false;
    listApplications({ limit: 50 })
      .then((result) => {
        if (cancelled) return;
        setApplications(result.data);
        setTotal(result.total);
      })
      .catch((error) => {
        if (!cancelled) setLoadError(getErrorMessage(error));
      })
      .finally(() => {
        if (!cancelled) setLoading(false);
      });
    return () => { cancelled = true; };
  }, []);

    const handleDragEnd = ({ active, over }) => {
    if (!over) return; // dropped outside every column
    const application = applications.find((item) => item._id === active.id);
    const status = over.id; // only columns are droppable, so this is a status
    if (!application || application.status === status || pendingIds.has(application._id)) return;
    if (!STATUSES.some((item) => item.value === status)) return;

    setUpdateError('');
    setPendingIds((current) => new Set(current).add(application._id));
    setApplications((current) => current.map((item) => (
      item._id === application._id ? { ...item, status } : item
    )));

    changeStatus(application._id, { status })
      .catch((error) => {
        setApplications((current) => current.map((item) => (
          item._id === application._id ? { ...item, status: application.status } : item
        )));
        setUpdateError(getErrorMessage(error));
      })
      .finally(() => {
        setPendingIds((current) => {
          const next = new Set(current);
          next.delete(application._id);
          return next;
        });
      });
  };

  const grouped = STATUSES.map((status) => ({
    ...status,
    applications: applications.filter((application) => application.status === status.value),
  }));

  if (loading) return <p className="muted">Loading board…</p>;
  if (loadError) return <p className="error">{loadError}</p>;

  return (
    <>
      <div className="page-header">
        <h1>Application board</h1>
      </div>
      {updateError && <p className="error" role="alert">{updateError}</p>}
      {total > 50 && (
        <p className="muted board-limit-note">Showing the first 50 of {total} applications.</p>
      )}
      {applications.length === 0 && (
        <p className="muted board-empty">No applications yet. Add your first one!</p>
      )}
      <DndContext sensors={sensors} onDragEnd={handleDragEnd}>
        <div className="board-columns">
          {grouped.map((status) => (
            <BoardColumn
              key={status.value}
              status={status}
              applications={status.applications}
              pendingIds={pendingIds}
            />
          ))}
        </div>
      </DndContext>
    </>
  );
}
