import React, { useState, useEffect } from 'react';
import Layout from '../components/Layout';
import PatientForm from '../components/PatientForm';
import QueueTable from '../components/QueueTable';
import TokenCard from '../components/TokenCard';
import { doctorService } from '../services/doctor.service';
import { appointmentService } from '../services/appointment.service';
import { useQueue } from '../hooks/useQueue';
import {
  Users,
  UserPlus,
  RefreshCw,
  Printer,
  Calendar,
  Layers,
  X,
  Stethoscope,
} from 'lucide-react';

const ReceptionDashboard = () => {
  const [doctors, setDoctors] = useState([]);
  const [selectedDoctorId, setSelectedDoctorId] = useState('');
  const [loadingDoctors, setLoadingDoctors] = useState(true);
  const [isRegistering, setIsRegistering] = useState(false);
  const [submittingRegistration, setSubmittingRegistration] = useState(false);
  const [activeTokenModal, setActiveTokenModal] = useState(null);

  // Load doctors
  useEffect(() => {
    const loadDoctors = async () => {
      try {
        setLoadingDoctors(true);
        const data = await doctorService.getAll();
        setDoctors(data || []);
        if (data?.length > 0) {
          setSelectedDoctorId(data[0].id);
        }
      } catch (err) {
        console.error('Failed to load doctors:', err);
      } finally {
        setLoadingDoctors(false);
      }
    };
    loadDoctors();
  }, []);

  // Hook for selected doctor's real-time queue
  const { queue, status, loading: queueLoading, refetch, cancelAppointment, recallPatient } = useQueue(
    selectedDoctorId
  );

  const handleOfflineRegister = async (formData) => {
    try {
      setSubmittingRegistration(true);
      const res = await appointmentService.bookOffline(formData);
      setActiveTokenModal({
        appointment: res.appointment,
        eta: res.eta,
      });
      setIsRegistering(false);
      refetch();
    } catch (err) {
      alert(err.message || 'Failed to register patient');
    } finally {
      setSubmittingRegistration(false);
    }
  };

  const handleCancel = async (appointmentId, reason) => {
    try {
      await cancelAppointment(appointmentId, reason);
    } catch (err) {
      alert(err.message || 'Failed to cancel appointment');
    }
  };

  const handleRecall = async (appointmentId) => {
    try {
      await recallPatient(appointmentId);
    } catch (err) {
      alert(err.message || 'Failed to recall patient');
    }
  };

  const selectedDoctor = doctors.find((d) => d.id === selectedDoctorId);

  return (
    <Layout>
      <div className="space-y-6">
        {/* Top Header Bar */}
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 bg-white p-5 rounded-2xl border border-slate-200 shadow-sm">
          <div>
            <span className="text-xs font-bold text-teal-600 uppercase tracking-wider">
              Reception Desk & Walk-In Token Allocation
            </span>
            <h1 className="text-xl sm:text-2xl font-black text-slate-900 mt-1">
              OPD Reception Management
            </h1>
          </div>

          <div className="flex items-center gap-3">
            <button
              onClick={() => setIsRegistering(!isRegistering)}
              className="inline-flex items-center gap-2 px-4 py-2.5 bg-teal-600 hover:bg-teal-700 text-white font-semibold text-xs rounded-xl shadow-sm transition"
            >
              <UserPlus className="w-4 h-4" />
              {isRegistering ? 'Close Walk-In Form' : 'Register Walk-In Patient'}
            </button>

            <button
              onClick={refetch}
              title="Refresh Queue"
              className="p-2.5 bg-slate-100 hover:bg-slate-200 text-slate-700 rounded-xl transition"
            >
              <RefreshCw className={`w-4 h-4 ${queueLoading ? 'animate-spin' : ''}`} />
            </button>
          </div>
        </div>

        {/* Modal/Accordion for Walk-In Registration */}
        {isRegistering && (
          <div className="bg-white rounded-2xl border border-teal-200 shadow-lg p-6 animate-in fade-in duration-200">
            <div className="flex items-center justify-between border-b border-slate-100 pb-3 mb-4">
              <h2 className="text-base font-bold text-slate-800 flex items-center gap-2">
                <UserPlus className="w-5 h-5 text-teal-600" /> Issue Offline Walk-In Token
              </h2>
              <button
                onClick={() => setIsRegistering(false)}
                className="p-1 text-slate-400 hover:text-slate-600 rounded-lg"
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            <PatientForm
              doctors={doctors}
              defaultDoctorId={selectedDoctorId}
              onSubmit={handleOfflineRegister}
              loading={submittingRegistration}
              isOffline={true}
            />
          </div>
        )}

        {/* Doctor Selector & Queue Stats Overview */}
        <div className="grid grid-cols-1 md:grid-cols-4 gap-4">
          {/* Doctor Switcher */}
          <div className="bg-white p-4 rounded-xl border border-slate-200 shadow-sm flex flex-col justify-center">
            <label className="block text-xs font-bold text-slate-500 uppercase tracking-wider mb-1.5 flex items-center gap-1.5">
              <Stethoscope className="w-4 h-4 text-teal-600" /> Active Doctor Queue
            </label>
            <select
              value={selectedDoctorId}
              onChange={(e) => setSelectedDoctorId(e.target.value)}
              className="w-full p-2 bg-slate-50 border border-slate-200 rounded-lg text-sm font-semibold text-slate-800 focus:outline-none focus:ring-2 focus:ring-teal-500"
            >
              {doctors.map((doc) => (
                <option key={doc.id} value={doc.id}>
                  {doc.name} ({doc.department?.name || 'General'})
                </option>
              ))}
            </select>
          </div>

          {/* Quick Counter: Waiting */}
          <div className="bg-white p-4 rounded-xl border border-slate-200 shadow-sm flex items-center gap-4">
            <div className="w-12 h-12 rounded-xl bg-amber-50 text-amber-600 flex items-center justify-center font-bold text-xl border border-amber-200">
              {status?.waitingCount ?? 0}
            </div>
            <div>
              <p className="text-xs text-slate-500 font-medium uppercase tracking-wider">In Waiting Room</p>
              <h4 className="text-lg font-extrabold text-slate-800">
                {status?.waitingCount ? `${status.waitingCount} Patients` : 'Queue Clear'}
              </h4>
            </div>
          </div>

          {/* Quick Counter: Completed */}
          <div className="bg-white p-4 rounded-xl border border-slate-200 shadow-sm flex items-center gap-4">
            <div className="w-12 h-12 rounded-xl bg-emerald-50 text-emerald-600 flex items-center justify-center font-bold text-xl border border-emerald-200">
              {status?.completedCount ?? 0}
            </div>
            <div>
              <p className="text-xs text-slate-500 font-medium uppercase tracking-wider">Completed Today</p>
              <h4 className="text-lg font-extrabold text-slate-800">
                {status?.completedCount ? `${status.completedCount} Consulted` : '0 Consulted'}
              </h4>
            </div>
          </div>

          {/* Quick Counter: Total Tokens */}
          <div className="bg-white p-4 rounded-xl border border-slate-200 shadow-sm flex items-center gap-4">
            <div className="w-12 h-12 rounded-xl bg-teal-50 text-teal-600 flex items-center justify-center font-bold text-xl border border-teal-200">
              {status?.totalToday ?? 0}
            </div>
            <div>
              <p className="text-xs text-slate-500 font-medium uppercase tracking-wider">Total Issued Today</p>
              <h4 className="text-lg font-extrabold text-slate-800">
                {status?.totalToday ? `${status.totalToday} Tokens` : '0 Tokens'}
              </h4>
            </div>
          </div>
        </div>

        {/* Full Queue Management Table */}
        <div className="space-y-2">
          <div className="flex items-center justify-between">
            <h2 className="text-base font-bold text-slate-800 flex items-center gap-2">
              <Layers className="w-4 h-4 text-teal-600" />
              Live Queue: {selectedDoctor ? selectedDoctor.name : 'Doctor'}
            </h2>
            <span className="text-xs text-slate-500">
              Updates in real-time across all screens via Socket.IO
            </span>
          </div>

          <QueueTable
            appointments={queue}
            isReception={true}
            onCancel={handleCancel}
            onRecall={handleRecall}
            onSelectToken={(appt) => setActiveTokenModal({ appointment: appt, eta: null })}
          />
        </div>

        {/* Token Slip Popup Modal */}
        {activeTokenModal && (
          <div className="fixed inset-0 z-50 bg-slate-900/60 backdrop-blur-sm flex items-center justify-center p-4">
            <div className="bg-white rounded-2xl p-6 max-w-md w-full relative shadow-2xl">
              <button
                onClick={() => setActiveTokenModal(null)}
                className="absolute top-4 right-4 text-slate-400 hover:text-slate-600 p-1 rounded-lg"
              >
                <X className="w-5 h-5" />
              </button>
              <TokenCard
                appointment={activeTokenModal.appointment}
                eta={activeTokenModal.eta}
                showPrint={true}
              />
            </div>
          </div>
        )}
      </div>
    </Layout>
  );
};

export default ReceptionDashboard;
