import axios from 'axios';

// Create axios instance with base configuration
// In production (Vercel), set VITE_API_BASE_URL to your backend URL (e.g., https://your-api.example.com)
const api = axios.create({
  baseURL: import.meta.env.VITE_API_BASE_URL || '/api',
  headers: {
    'Content-Type': 'application/json',
  },
});

// Add request interceptor to attach token to requests
api.interceptors.request.use(
  (config) => {
    const token = localStorage.getItem('token');
    if (token) {
      config.headers.Authorization = `Bearer ${token}`;
    }
    return config;
  },
  (error) => {
    return Promise.reject(error);
  }
);

// Add response interceptor to handle errors
api.interceptors.response.use(
  (response) => response,
  (error) => {
    if (error.response?.status === 401) {
      localStorage.removeItem('token');
      localStorage.removeItem('user');
    }
    error.normalizedMessage = error.response?.data?.message || error.message || 'Unexpected error communicating with the server';
    return Promise.reject(error);
  }
);

export const authAPI = {
  signup: async (data) => {
    const response = await api.post('/auth/signup', data);
    return response.data;
  },
  login: async (data) => {
    const response = await api.post('/auth/login', data);
    return response.data;
  },
  verify: async () => {
    const response = await api.get('/auth/verify');
    return response.data;
  },
  health: async () => {
    const response = await api.get('/health');
    return response.data;
  },
};

export const transactionsAPI = {
  list: async (params = {}) => {
    const response = await api.get('/transactions', { params });
    return response.data;
  },
  update: async (id, payload) => {
    const response = await api.patch(`/transactions/${id}`, payload);
    return response.data;
  },
};

export const anomaliesAPI = {
  list: async (params = {}) => {
    const response = await api.get('/anomalies', { params });
    return response.data;
  },
  update: async (id, payload) => {
    const response = await api.patch(`/anomalies/${id}`, payload);
    return response.data;
  },
};

export const uploadsAPI = {
  list: async () => {
    const response = await api.get('/uploads');
    return response.data;
  },
  upload: async (formData, config = {}) => {
    const response = await api.post('/uploads', formData, {
      headers: { 'Content-Type': 'multipart/form-data' },
      ...config,
    });
    return response.data;
  },
  download: async (id) => {
    const response = await api.get(`/uploads/${id}/download`, { responseType: 'blob' });
    return response;
  },
};

export const dashboardAPI = {
  stats: async () => {
    const response = await api.get('/dashboard/stats');
    return response.data;
  },
  trends: async () => {
    const response = await api.get('/dashboard/trends');
    return response.data;
  },
  categories: async () => {
    const response = await api.get('/dashboard/categories');
    return response.data;
  },
};

export const notificationsAPI = {
  list: async (params = {}) => {
    const response = await api.get('/notifications', { params });
    return response.data;
  },
  markRead: async (id) => {
    const response = await api.patch(`/notifications/${id}/read`);
    return response.data;
  },
  markAll: async () => {
    const response = await api.patch('/notifications/mark-all');
    return response.data;
  },
};

export const preferencesAPI = {
  get: async () => {
    const response = await api.get('/preferences');
    return response.data;
  },
  update: async (payload) => {
    const response = await api.put('/preferences', payload);
    return response.data;
  },
};

export const reportsAPI = {
  generate: async (payload, config = {}) =>
    api.post('/reports/generate', payload, {
      responseType: 'blob',
      ...config,
    }),
};

// User management utilities
export const userUtils = {
  // Save user data and token to localStorage
  saveUserData: (token, user) => {
    localStorage.setItem('token', token);
    localStorage.setItem('user', JSON.stringify(user));
  },

  // Get user data from localStorage
  getUserData: () => {
    const user = localStorage.getItem('user');
    return user ? JSON.parse(user) : null;
  },

  // Get token from localStorage
  getToken: () => {
    return localStorage.getItem('token');
  },

  // Clear user data from localStorage
  clearUserData: () => {
    localStorage.removeItem('token');
    localStorage.removeItem('user');
  },

  // Check if user is authenticated
  isAuthenticated: () => {
    return !!localStorage.getItem('token');
  },
};

export default api;

