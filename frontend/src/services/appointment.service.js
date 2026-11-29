import api from '../lib/axios';

export const appointmentService = {
  async bookOnline(data) {
    const res = await api.post('/appointments/online', data);
    return res.data;
  },

  async bookOffline(data) {
    const res = await api.post('/appointments/offline', data);
    return res.data;
  },

  async getAll(params = {}) {
    const res = await api.get('/appointments', { params });
    return res.data;
  },

  async getById(id) {
    const res = await api.get(`/appointments/${id}`);
    return res.data;
  },

  async update(id, data) {
    const res = await api.put(`/appointments/${id}`, data);
    return res.data;
  },

  async cancel(id, reason) {
    const res = await api.post(`/appointments/${id}/cancel`, { reason });
    return res.data;
  },
};
