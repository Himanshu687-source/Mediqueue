import api from '../lib/axios';

export const authService = {
  async login(email, password) {
    const res = await api.post('/auth/login', { email, password });
    return res.data; // { user, token }
  },

  async register(userData) {
    const res = await api.post('/auth/register', userData);
    return res.data;
  },

  async getCurrentUser() {
    const res = await api.get('/auth/me');
    return res.data.user;
  },
};
