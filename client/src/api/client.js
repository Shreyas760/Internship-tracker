import axios from 'axios';

export const TOKEN_KEY = 'tracker_token';

const api = axios.create({
  baseURL: import.meta.env.VITE_API_URL || '/api',
});

// Attach the token to every request
api.interceptors.request.use((config) => {
  const token = localStorage.getItem(TOKEN_KEY);
  if (token) config.headers.Authorization = `Bearer ${token}`;
  return config;
});

// If the server rejects our token (expired or invalid), tell the app to log out.
// Only fires when we actually had a token, so wrong-password errors on the
// login form are not affected.
api.interceptors.response.use(
  (response) => response,
  (error) => {
    if (error.response?.status === 401 && localStorage.getItem(TOKEN_KEY)) {
      window.dispatchEvent(new Event('auth:logout'));
    }
    return Promise.reject(error);
  }
);

// One place that turns any error into a readable message
export function getErrorMessage(error) {
  return (
    error.response?.data?.message ||
    (error.request ? 'Cannot reach the server. Is it running?' : 'Something went wrong')
  );
}

export default api;