import api from './client';

// The server wraps results as { success, data: {...} }, so we unwrap here
export const register = async (body) => (await api.post('/auth/register', body)).data.data;
export const login = async (body) => (await api.post('/auth/login', body)).data.data;
export const getMe = async () => (await api.get('/auth/me')).data.data.user;