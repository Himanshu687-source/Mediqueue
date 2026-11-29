import api from '../lib/axios';

export const doctorService = {
  async getAll(params = {}) {
    const res = await api.get('/doctors', { params });
    return res.data;
  },

  async getById(id) {
    const res = await api.get(`/doctors/${id}`);
    return res.data;
  },

  async create(data) {
    const res = await api.post('/doctors', data);
    return res.data;
  },

  async update(id, data) {
    const res = await api.put(`/doctors/${id}`, data);
    return res.data;
  },

  async delete(id) {
    const res = await api.delete(`/doctors/${id}`);
    return res.data;
  },

  // Hospitals & Departments helper methods
  async getHospitals() {
    const res = await api.get('/hospitals');
    return res.data;
  },

  async createHospital(data) {
    const res = await api.post('/hospitals', data);
    return res.data;
  },

  async deleteHospital(id) {
    const res = await api.delete(`/hospitals/${id}`);
    return res.data;
  },

  async getDepartments(params = {}) {
    const res = await api.get('/departments', { params });
    return res.data;
  },

  async createDepartment(data) {
    const res = await api.post('/departments', data);
    return res.data;
  },

  async deleteDepartment(id) {
    const res = await api.delete(`/departments/${id}`);
    return res.data;
  },

  async getDailyAnalytics(params = {}) {
    const res = await api.get('/analytics/daily', { params });
    return res.data;
  },
};
