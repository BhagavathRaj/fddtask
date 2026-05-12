import axios from 'axios';

const baseURL = import.meta.env.VITE_API_URL || 'http://localhost:8000/api';

const api = axios.create({ baseURL });

api.interceptors.request.use((config) => {
  const token = localStorage.getItem('access_token');
  if (token) {
    config.headers.Authorization = `Bearer ${token}`;
  }
  return config;
});

let isRefreshing = false;
let pendingRequests = [];

const resolvePending = (token) => {
  pendingRequests.forEach((cb) => cb(token));
  pendingRequests = [];
};

api.interceptors.response.use(
  (res) => res,
  async (error) => {
    const originalRequest = error.config;
    const status = error.response?.status;
    const refresh = localStorage.getItem('refresh_token');

    if (status === 401 && refresh && !originalRequest._retry && !originalRequest.url.includes('/auth/')) {
      originalRequest._retry = true;

      if (isRefreshing) {
        return new Promise((resolve) => {
          pendingRequests.push((token) => {
            originalRequest.headers.Authorization = `Bearer ${token}`;
            resolve(api(originalRequest));
          });
        });
      }

      isRefreshing = true;
      try {
        const { data } = await axios.post(`${baseURL}/auth/refresh/`, { refresh });
        localStorage.setItem('access_token', data.access);
        resolvePending(data.access);
        originalRequest.headers.Authorization = `Bearer ${data.access}`;
        return api(originalRequest);
      } catch (refreshError) {
        localStorage.removeItem('access_token');
        localStorage.removeItem('refresh_token');
        localStorage.removeItem('user');
        window.location.href = '/login';
        return Promise.reject(refreshError);
      } finally {
        isRefreshing = false;
      }
    }

    return Promise.reject(error);
  }
);

export const authApi = {
  login: (email, password) => api.post('/auth/login/', { email, password }),
  me: () => api.get('/auth/me/'),
};

export const usersApi = {
  list: () => api.get('/users/'),
  create: (payload) => api.post('/users/', payload),
  remove: (id) => api.delete(`/users/${id}/`),
  assignable: () => api.get('/users/assignable/'),
};

export const tasksApi = {
  list: (params = {}) => api.get('/tasks/', { params }),
  create: (payload) => api.post('/tasks/', payload),
  update: (id, payload) => api.patch(`/tasks/${id}/`, payload),
  remove: (id) => api.delete(`/tasks/${id}/`),
  updateStatus: (id, status) => api.patch(`/tasks/${id}/status/`, { status }),
  assign: (id, assignedTo) => api.patch(`/tasks/${id}/assign/`, { assigned_to: assignedTo }),
};

export default api;
