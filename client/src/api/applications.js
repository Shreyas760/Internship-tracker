import api from './client';

// List returns the whole body: { data, page, limit, total, totalPages }
export const listApplications = async (params) =>
  (await api.get('/applications', { params })).data;

export const getApplication = async (id) =>
  (await api.get(`/applications/${id}`)).data.data.application;

export const createApplication = async (body) =>
  (await api.post('/applications', body)).data.data.application;

export const updateApplication = async (id, body) =>
  (await api.put(`/applications/${id}`, body)).data.data.application;

export const deleteApplication = async (id) => {
  await api.delete(`/applications/${id}`);
};

export const changeStatus = async (id, body) =>
  (await api.patch(`/applications/${id}/status`, body)).data.data.application;

export const getStats = async () => {
  const body = (await api.get('/applications/stats')).data;
  return body.data?.stats ?? body.data ?? body;
};