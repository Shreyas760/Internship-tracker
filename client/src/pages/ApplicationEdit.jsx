import { useEffect, useState } from 'react';
import { Link, useNavigate, useParams } from 'react-router-dom';
import { getApplication, updateApplication } from '../api/applications';
import { getErrorMessage } from '../api/client';
import ApplicationForm from '../components/ApplicationForm';

export default function ApplicationEdit() {
  const { id } = useParams();
  const navigate = useNavigate();
  const [application, setApplication] = useState(null);
  const [loadError, setLoadError] = useState('');
  const [error, setError] = useState('');
  const [submitting, setSubmitting] = useState(false);

  useEffect(() => {
    getApplication(id).then(setApplication).catch((err) => setLoadError(getErrorMessage(err)));
  }, [id]);

  const handleSubmit = async (payload) => {
    setError('');
    setSubmitting(true);
    try {
      await updateApplication(id, payload);
      navigate(`/applications/${id}`);
    } catch (err) {
      setError(getErrorMessage(err));
      setSubmitting(false);
    }
  };

  if (loadError) return <p className="error">{loadError} <Link to="/applications">Back</Link></p>;
  if (!application) return <p className="muted">Loading…</p>;

  return (
    <>
      <div className="page-header">
        <h1>Edit application</h1>
        <Link to={`/applications/${id}`}>Cancel</Link>
      </div>
      <ApplicationForm
        initial={application}
        onSubmit={handleSubmit}
        submitLabel="Save changes"
        error={error}
        submitting={submitting}
      />
    </>
  );
}