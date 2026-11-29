import React, { useState, useEffect } from 'react';
import Layout from '../components/Layout';
import QueueTable from '../components/QueueTable';
import StatusBadge from '../components/StatusBadge';
import { useAuth } from '../contexts/AuthContext';
import { useQueue } from '../hooks/useQueue';
import { doctorService } from '../services/doctor.service';
import {
  PhoneCall,
  Play,
  CheckCircle,
  SkipForward,
  Clock,
  User,
  Activity,
  AlertCircle,
  Hash,
  RefreshCw,
  Stethoscope,
} from 'lucide-react';

const DoctorDashboard = () => {
  const { user, role } = useAuth();
  const [doctors, setDoctors] = useState([]);
  const [selectedDoctorId, setSelectedDoctorId] = useState(user?.doctorId || '');
  const [consultationTimer, setConsultationTimer] = useState(0);

  // Load doctors if doctorId not bound or user is ADMIN
  useEffect(() => {
    const fetchDoctors = async () => {
      try {
        const docs = await doctorService.getAll();
        setDoctors(docs || []);
        if (!selectedDoctorId && docs?.length > 0) {
          setSelectedDoctorId(docs[0].id);
        }
      } catch (err) {
        console.error('Failed to load doctors list:', err);
      }
    };
    fetchDoctors();
  }, [user]);

  const {
    queue,
    status,
    loading,
    error,
    refetch,
    callNext,
    startConsultation,
    completeConsultation,
    skipPatient,
    recallPatient,
    cancelAppointment,
  } = useQueue(selectedDoctorId);

  const currentPatient = status?.currentPatient;

  // Consultation elapsed timer
  useEffect(() => {
    let interval = null;
    if (currentPatient && currentPatient.status === 'IN_CONSULTATION') {
      const startTime = new Date(currentPatient.updatedAt).getTime();
      interval = setInterval(() => {
        const seconds = Math.floor((Date.now() - startTime) / 1000);
        setConsultationTimer(Math.max(0, seconds));
      }, 1000);
    } else {
      setConsultationTimer(0);
    }
    return () => clearInterval(interval);
  }, [currentPatient]);

  const formatTimer = (totalSeconds) => {
    const mins = Math.floor(totalSeconds / 60);
    const secs = totalSeconds % 60;
    return `${String(mins).padStart(2, '0')}:${String(secs).padStart(2, '0')}`;
  };

  const handleAction = async (actionFn, appointmentId) => {
    try {
      await actionFn(appointmentId);
    } catch (err) {
      alert(err.message || 'Action failed');
    }
  };

  const selectedDoctorObj = doctors.find((d) => d.id === selectedDoctorId);

  return (
    <Layout>
      <div className="space-y-6">
        {/* Doctor Header Bar */}
        <div className="bg-white p-5 rounded-2xl border border-slate-200 shadow-sm flex flex-col md:flex-row md:items-center justify-between gap-4">
          <div>
            <span className="text-xs font-bold text-teal-600 uppercase tracking-wider flex items-center gap-1.5">
              <Stethoscope className="w-4 h-4" /> Doctor Outpatient Desk
            </span>
            <h1 className="text-xl sm:text-2xl font-black text-slate-900 mt-1">
              {selectedDoctorObj ? selectedDoctorObj.name : 'Doctor Cabin'}
            </h1>
            <p className="text-xs text-slate-500">
              {selectedDoctorObj?.specialization} — {selectedDoctorObj?.department?.name}
            </p>
          </div>

          <div className="flex items-center gap-3">
            {/* If Admin or multi-doctor desk, allow switching */}
            {(role === 'ADMIN' || !user?.doctorId) && (
              <select
                value={selectedDoctorId}
                onChange={(e) => setSelectedDoctorId(e.target.value)}
                className="p-2 bg-slate-50 border border-slate-200 rounded-lg text-xs font-semibold text-slate-800 focus:outline-none focus:ring-2 focus:ring-teal-500"
              >
                {doctors.map((doc) => (
                  <option key={doc.id} value={doc.id}>
                    {doc.name} ({doc.specialization})
                  </option>
                ))}
              </select>
            )}

            <button
              onClick={refetch}
              title="Refresh Queue"
              className="p-2.5 bg-slate-100 hover:bg-slate-200 text-slate-700 rounded-xl transition"
            >
              <RefreshCw className={`w-4 h-4 ${loading ? 'animate-spin' : ''}`} />
            </button>
          </div>
        </div>

        {/* Hero Card: Current Active Patient In Consultation */}
        <div className="bg-gradient-to-br from-slate-900 to-slate-800 text-white rounded-2xl p-6 sm:p-8 shadow-xl relative overflow-hidden">
          <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-6">
            {/* Left: Current Patient Details */}
            <div className="space-y-2 max-w-xl">
              <div className="flex items-center gap-2">
                <span className="text-xs font-bold uppercase tracking-wider text-teal-400 bg-slate-800 px-3 py-1 rounded-full border border-teal-500/30">
                  {currentPatient ? `Active Patient: ${currentPatient.status}` : 'Doctor Cabin Idle'}
                </span>
                {currentPatient && (
                  <span className="text-xs font-mono font-bold text-teal-300">
                    Source: {currentPatient.source}
                  </span>
                )}
              </div>

              {currentPatient ? (
                <div>
                  <div className="flex items-baseline gap-3">
                    <span className="text-5xl sm:text-6xl font-black text-white font-mono tracking-tight">
                      #{currentPatient.tokenNumber}
                    </span>
                    <div>
                      <h2 className="text-2xl font-bold text-white">
                        {currentPatient.patient?.name}
                      </h2>
                      <p className="text-xs text-slate-400 flex items-center gap-2 mt-0.5">
                        <User className="w-3.5 h-3.5" />
                        {currentPatient.patient?.age} yrs • {currentPatient.patient?.gender} •{' '}
                        {currentPatient.patient?.phone}
                      </p>
                    </div>
                  </div>
                </div>
              ) : (
                <div className="py-4">
                  <h2 className="text-xl font-bold text-slate-200">No Patient Inside Consultation Room</h2>
                  <p className="text-xs text-slate-400 mt-1">
                    Click "Call Next Patient" to summon the next patient in line.
                  </p>
                </div>
              )}
            </div>

            {/* Middle: Timer if IN_CONSULTATION */}
            {currentPatient?.status === 'IN_CONSULTATION' && (
              <div className="bg-slate-800/80 border border-teal-500/30 rounded-xl p-4 text-center min-w-[150px]">
                <p className="text-[10px] font-bold text-teal-400 uppercase tracking-widest flex items-center justify-center gap-1">
                  <Clock className="w-3 h-3" /> Consultation Time
                </p>
                <div className="text-3xl font-mono font-bold text-white mt-1">
                  {formatTimer(consultationTimer)}
                </div>
                <p className="text-[10px] text-slate-400 mt-0.5">
                  Target: ~{selectedDoctorObj?.avgConsultationMinutes || 10}m
                </p>
              </div>
            )}

            {/* Right: Primary Doctor Action Buttons */}
            <div className="flex flex-wrap items-center gap-2.5">
              {/* Call Next Button */}
              {(!currentPatient || currentPatient.status !== 'IN_CONSULTATION') && (
                <button
                  onClick={() => handleAction(callNext)}
                  disabled={status?.waitingCount === 0}
                  className="px-5 py-3 bg-teal-500 hover:bg-teal-400 text-slate-950 font-bold rounded-xl text-sm transition shadow-lg shadow-teal-500/25 flex items-center gap-2 disabled:opacity-40"
                >
                  <PhoneCall className="w-4 h-4 stroke-[2.5]" />
                  Call Next Patient ({status?.waitingCount ?? 0} waiting)
                </button>
              )}

              {/* Start Consultation Button */}
              {currentPatient?.status === 'CALLED' && (
                <button
                  onClick={() => handleAction(startConsultation, currentPatient.id)}
                  className="px-5 py-3 bg-blue-500 hover:bg-blue-400 text-white font-bold rounded-xl text-sm transition shadow-lg shadow-blue-500/25 flex items-center gap-2"
                >
                  <Play className="w-4 h-4 fill-white" />
                  Start Consultation
                </button>
              )}

              {/* Complete Consultation Button */}
              {currentPatient && (
                <button
                  onClick={() => handleAction(completeConsultation, currentPatient.id)}
                  className="px-5 py-3 bg-emerald-500 hover:bg-emerald-400 text-white font-bold rounded-xl text-sm transition shadow-lg shadow-emerald-500/25 flex items-center gap-2"
                >
                  <CheckCircle className="w-4 h-4" />
                  Complete Consultation
                </button>
              )}

              {/* Skip Patient Button */}
              {currentPatient && (
                <button
                  onClick={() => handleAction(skipPatient, currentPatient.id)}
                  className="px-4 py-3 bg-slate-800 hover:bg-slate-700 text-slate-300 font-semibold rounded-xl text-sm border border-slate-700 transition flex items-center gap-1.5"
                  title="Mark as skipped / no-show"
                >
                  <SkipForward className="w-4 h-4" /> Skip Patient
                </button>
              )}
            </div>
          </div>
        </div>

        {/* Upcoming Next 3-5 Patients Queue Summary Cards */}
        {status?.nextPatients?.length > 0 && (
          <div className="space-y-2">
            <h3 className="text-xs font-bold text-slate-600 uppercase tracking-wider">
              Up Next in Waiting Room:
            </h3>
            <div className="grid grid-cols-1 sm:grid-cols-2 md:grid-cols-5 gap-3">
              {status.nextPatients.map((p, idx) => (
                <div
                  key={p.id}
                  className="bg-white p-3.5 rounded-xl border border-slate-200 shadow-sm flex items-center justify-between"
                >
                  <div>
                    <span className="text-[10px] font-bold text-teal-700 bg-teal-50 px-1.5 py-0.5 rounded">
                      #{idx + 1} Up Next
                    </span>
                    <h4 className="font-mono font-bold text-lg text-slate-800 mt-1">
                      Token #{p.tokenNumber}
                    </h4>
                    <p className="text-xs text-slate-500 truncate max-w-[120px]">
                      {p.patient?.name}
                    </p>
                  </div>
                  <button
                    onClick={() => handleAction(callNext, p.id)}
                    title="Call this patient directly"
                    className="p-2 bg-teal-50 hover:bg-teal-100 text-teal-700 rounded-lg transition"
                  >
                    <PhoneCall className="w-4 h-4" />
                  </button>
                </div>
              ))}
            </div>
          </div>
        )}

        {/* Full Queue Table for Doctor */}
        <div className="space-y-2 pt-2">
          <div className="flex items-center justify-between">
            <h2 className="text-base font-bold text-slate-800 flex items-center gap-2">
              <Activity className="w-4 h-4 text-teal-600" /> Complete Daily Patient Queue
            </h2>
            <div className="flex items-center gap-3 text-xs text-slate-500">
              <span>Total: <b>{status?.totalToday ?? 0}</b></span>
              <span>Waiting: <b>{status?.waitingCount ?? 0}</b></span>
              <span>Done: <b>{status?.completedCount ?? 0}</b></span>
              <span>Skipped: <b>{status?.skippedCount ?? 0}</b></span>
            </div>
          </div>

          <QueueTable
            appointments={queue}
            isDoctor={true}
            onCall={(id) => handleAction(callNext, id)}
            onStart={(id) => handleAction(startConsultation, id)}
            onComplete={(id) => handleAction(completeConsultation, id)}
            onSkip={(id) => handleAction(skipPatient, id)}
            onRecall={(id) => handleAction(recallPatient, id)}
            onCancel={(id, reason) => handleAction((tId) => cancelAppointment(tId, reason), id)}
          />
        </div>
      </div>
    </Layout>
  );
};

export default DoctorDashboard;
