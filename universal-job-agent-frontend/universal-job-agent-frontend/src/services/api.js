
import axios from "axios";

const api = axios.create({
  baseURL: "http://localhost:8080",
  headers: {
    Accept: "application/json"
  }
});

// Attach JWT only to requests that require authentication
api.interceptors.request.use(
  (config) => {
    const token = localStorage.getItem("token");

    const isAuthRequest = config.url?.includes("/api/auth/");

    if (token && !isAuthRequest) {
      config.headers.Authorization = `Bearer ${token}`;
    }

    return config;
  },
  (error) => Promise.reject(error)
);

export default api;
