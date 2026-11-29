import { useState, useEffect, useCallback } from 'react';
import { queueService } from '../services/queue.service';
import { getSocket } from '../lib/socket';

export const useQueue = (doctorId, date) => {
  const [queue, setQueue] = useState([]);
  const [status, setStatus] = useState(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(null);
  const [lastCalledToken, setLastCalledToken] = useState(null);

  const fetchQueueData = useCallback(async () => {
    if (!doctorId) return;
    try {
      setLoading(true);
      setError(null);
      const [queueData, statusData] = await Promise.all([
        queueService.getDoctorQueue(doctorId, date),
        queueService.getDoctorQueueStatus(doctorId, date),
      ]);
      setQueue(queueData || []);
      setStatus(statusData || null);
    } catch (err) {
      console.error('Error fetching queue data:', err);
      setError(err.message || 'Failed to load queue data');
    } finally {
      setLoading(false);
    }
  }, [doctorId, date]);

  useEffect(() => {
    fetchQueueData();

    if (!doctorId) return;

    const socket = getSocket();

    // Join room for this doctor
    socket.emit('join:doctor', doctorId);

    const handleQueueUpdated = (payload) => {
      console.log('[Socket] Queue updated event received:', payload);
      if (!payload.doctorId || payload.doctorId === doctorId) {
        fetchQueueData();
      }
    };

    const handleTokenCalled = (payload) => {
      console.log('[Socket] Token called event received:', payload);
      if (payload.doctorId === doctorId) {
        setLastCalledToken(payload);
        fetchQueueData();
      }
    };

    socket.on('queue:updated', handleQueueUpdated);
    socket.on('token:called', handleTokenCalled);

    return () => {
      socket.emit('leave:doctor', doctorId);
      socket.off('queue:updated', handleQueueUpdated);
      socket.off('token:called', handleTokenCalled);
    };
  }, [doctorId, fetchQueueData]);

  // Doctor Action Wrappers
  const callNext = async (appointmentId) => {
    try {
      const res = await queueService.callNext(doctorId, appointmentId);
      await fetchQueueData();
      return res;
    } catch (err) {
      throw err;
    }
  };

  const startConsultation = async (appointmentId) => {
    try {
      const res = await queueService.startConsultation(doctorId, appointmentId);
      await fetchQueueData();
      return res;
    } catch (err) {
      throw err;
    }
  };

  const completeConsultation = async (appointmentId) => {
    try {
      const res = await queueService.completeConsultation(doctorId, appointmentId);
      await fetchQueueData();
      return res;
    } catch (err) {
      throw err;
    }
  };

  const skipPatient = async (appointmentId) => {
    try {
      const res = await queueService.skipPatient(doctorId, appointmentId);
      await fetchQueueData();
      return res;
    } catch (err) {
      throw err;
    }
  };

  const recallPatient = async (appointmentId) => {
    try {
      const res = await queueService.recallPatient(doctorId, appointmentId);
      await fetchQueueData();
      return res;
    } catch (err) {
      throw err;
    }
  };

  const cancelAppointment = async (appointmentId, reason) => {
    try {
      const res = await queueService.cancelAppointment(doctorId, appointmentId, reason);
      await fetchQueueData();
      return res;
    } catch (err) {
      throw err;
    }
  };

  return {
    queue,
    status,
    loading,
    error,
    lastCalledToken,
    refetch: fetchQueueData,
    callNext,
    startConsultation,
    completeConsultation,
    skipPatient,
    recallPatient,
    cancelAppointment,
  };
};
