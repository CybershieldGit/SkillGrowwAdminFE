import axios, { type AxiosInstance } from 'axios';
import { toast } from 'sonner';

const API_URL = process.env.NEXT_PUBLIC_API_URL || 'https://dev-api.skillgroww.com';

export const api: AxiosInstance = axios.create({
  baseURL: API_URL,
  headers: { 'Content-Type': 'application/json' },
});

api.interceptors.request.use((config) => {
  if (typeof window === 'undefined') return config;
  const token = localStorage.getItem('access_token');
  if (token) config.headers.Authorization = `Bearer ${token}`;
  const orgId = localStorage.getItem('x_org_id');
  if (orgId) config.headers['x-org-id'] = orgId;
  // Default instance uses Content-Type: application/json — must not send that for multipart uploads
  // or the server receives JSON and req.isMultipart() is false.
  if (config.data instanceof FormData) {
    delete config.headers['Content-Type'];
  }
  return config;
});

api.interceptors.response.use(
  (response) => response,
  (error) => {
    if (typeof window !== 'undefined' && error.response?.status === 401) {
      localStorage.removeItem('access_token');
      localStorage.removeItem('refresh_token');
      localStorage.removeItem('user');
      localStorage.removeItem('x_org_id');
      window.location.href = '/login';
    }
    const msg = error.response?.data?.message ?? error.message ?? 'Request failed';
    if (typeof window !== 'undefined') {
      const display = Array.isArray(msg) ? msg.join(', ') : msg;
      toast.error(display);
    }
    return Promise.reject(error);
  }
);

export default api;
