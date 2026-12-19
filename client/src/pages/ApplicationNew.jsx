import { useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { createApplication } from '../api/applications';
import { getErrorMessage } from '../api/client';
import ApplicationForm from '../components/ApplicationForm';

export default function ApplicationNew() {
  const navigate = useNavigate();
  const [error, setError] = useState('');
  const [submitting, setSubmitting] = useState(false);

  const handleSubmit = async (payload) => {
    setError('');
    setSubmitting(true);
    try {
      const created = await createApplication(payload);
      navigate(`/applications/${created._id}`);
    } catch (err) {
      setError(getErrorMessage(err));
      setSubmitting(false);
    }
  };

  return (
    <>
      <div className="page-header">
        <h1>Add application</h1>
        <Link to="/applications">Cancel</Link>
      </div>
      <ApplicationForm onSubmit={handleSubmit} submitLabel="Create" error={error} submitting={submitting} />
    </>
  );
}