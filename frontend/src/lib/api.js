import axios from 'axios';

function detectApiUrl() {
  const env = import.meta.env?.VITE_API_URL;
  if (env) return env;
  const { protocol, hostname } = window.location;
  return `${protocol}//${hostname}:5000`;
}

const api = axios.create({
  baseURL: detectApiUrl()
});

api.interceptors.request.use((config) => {
  const token = localStorage.getItem('algocare_token');
  if (token) {
    config.headers.Authorization = `Bearer ${token}`;
  }
  return config;
});

export default api;

