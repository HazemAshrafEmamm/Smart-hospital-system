import axios from 'axios';

// Get the local IP address dynamically or use 0.0.0.0, fallback to localhost for dev
// We use 5100 because of the port conflict on 5000
const baseURL = import.meta.env.VITE_API_URL || 'http://localhost:5100/api';

const axiosInstance = axios.create({
  baseURL,
  headers: {
    'Content-Type': 'application/json',
  },
});

// Interceptor to add JWT token
axiosInstance.interceptors.request.use((config) => {
  const token = localStorage.getItem('token');
  if (token) {
    config.headers.Authorization = `Bearer ${token}`;
  }
  return config;
}, (error) => {
  return Promise.reject(error);
});

export default axiosInstance;
