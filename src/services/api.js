import axios from 'axios';

const API_URL = process.env.REACT_APP_API_URL || 'http://localhost:5000';

const api = axios.create({
    baseURL: API_URL,
});

// Add auth token to requests
api.interceptors.request.use(
    (config) => {
        const token = localStorage.getItem('supabase.auth.token');
        if (token) {
            try {
                const parsedToken = JSON.parse(token);
                config.headers.Authorization = `Bearer ${parsedToken.access_token}`;
            } catch (error) {
                console.error('Error parsing auth token:', error);
            }
        }

        // If we're sending FormData, don't set Content-Type header
        // Let the browser set it with the proper boundary
        if (config.data instanceof FormData) {
            delete config.headers['Content-Type'];
        }

        return config;
    },
    (error) => {
        return Promise.reject(error);
    }
);

// Add response interceptor for error handling
api.interceptors.response.use(
    (response) => response,
    (error) => {
        if (error.response?.status === 401) {
            // Token expired or invalid
            localStorage.removeItem('supabase.auth.token');
            window.location.href = '/login';
        }
        return Promise.reject(error);
    }
);

export const foodAPI = {
    getAll: () => api.get('/api/food'),
    getByCategory: (category) => api.get(`/api/food/category/${category}`),
    // create: (foodData) => api.post('/api/food', foodData, {
    //     headers: {
    //         'Content-Type': 'multipart/form-data'
    //     }
    // }),
    // update: (id, foodData) => api.put(`/api/food/${id}`, foodData, {
    //     headers: {
    //         'Content-Type': 'multipart/form-data'
    //     }
    // }),
    create: (foodData) => api.post('/api/food', foodData), // Removed headers
    update: (id, foodData) => api.put(`/api/food/${id}`, foodData), // Removed headers
    delete: (id) => api.delete(`/api/food/${id}`),
};

export const authAPI = {
    register: (userData) => api.post('/api/auth/register', userData),
    login: (credentials) => api.post('/api/auth/login', credentials),
    getUser: () => api.get('/api/auth/user'),
    logout: () => api.post('/api/auth/logout'),
};

export const cartAPI = {
    get: () => api.get('/api/cart'),
    addItem: (itemData) => api.post('/api/cart/add', itemData),
    removeItem: (itemId) => api.delete(`/api/cart/remove/${itemId}`),
    updateItem: (itemId, quantity) => api.put(`/api/cart/update/${itemId}`, { quantity }),
};

export default api;