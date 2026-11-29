import api from '../lib/axios';

export const queueService = {
  async getDoctorQueue(doctorId, date) {
    const params = date ? { date } : {};
    const res = await api.get(`/queues/${doctorId}`, { params });
    return res.data;
  },

  async getDoctorQueueStatus(doctorId, date) {
    const params = date ? { date } : {};
    const res = await api.get(`/queues/${doctorId}/status`, { params });
    return res.data;
  },

  async callNext(doctorId, appointmentId) {
    const res = await api.post(`/queues/${doctorId}/call`, { appointmentId });
    return res.data;
  },

  async startConsultation(doctorId, appointmentId) {
    const res = await api.post(`/queues/${doctorId}/start`, { appointmentId });
    return res.data;
  },

  async completeConsultation(doctorId, appointmentId) {
    const res = await api.post(`/queues/${doctorId}/complete`, { appointmentId });
    return res.data;
  },

  async skipPatient(doctorId, appointmentId) {
    const res = await api.post(`/queues/${doctorId}/skip`, { appointmentId });
    return res.data;
  },

  async recallPatient(doctorId, appointmentId) {
    const res = await api.post(`/queues/${doctorId}/recall`, { appointmentId });
    return res.data;
  },

  async cancelAppointment(doctorId, appointmentId, reason) {
    const res = await api.post(`/queues/${doctorId}/cancel`, { appointmentId, reason });
    return res.data;
  },
};
