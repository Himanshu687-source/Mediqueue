import React, { useState, useEffect } from 'react';
import Layout from '../components/Layout';
import PatientForm from '../components/PatientForm';
import TokenCard from '../components/TokenCard';
import { doctorService } from '../services/doctor.service';
import { appointmentService } from '../services/appointment.service';
import { getSocket } from '../lib/socket';
import { Stethoscope, Clock, CheckCircle2, RefreshCw } from 'lucide-react';

const PatientBooking = () => {
  const [doctors, setDoctors] = useState([]);
  const [selectedDoctorId, setSelectedDoctorId] = useState('');
  const [loadingDoctors, setLoadingDoctors] = useState(true);
  const [bookingLoading, setBookingLoading] = useState(false);
  const [bookedAppointment, setBookedAppointment] = useState(null);
  const [bookedEta, setBookedEta] = useState(null);
  const [liveStatusMessage, setLiveStatusMessage] = useState('');

  useEffect(() => {
    const fetchDoctors = async () => {
      try {
        setLoadingDoctors(true);
        const docs = await doctorService.getAll();
        setDoctors(docs || []);
        if (docs?.length > 0) {
          setSelectedDoctorId(docs[0].id);
        }
      } catch (err) {
        console.error('Failed to load doctors:', err);
      } finally {
        setLoadingDoctors(false);
      }
    };

    fetchDoctors();
  }, []);

  // Socket listener for live status update if patient booked an appointment
  useEffect(() => {
    if (!bookedAppointment?.id) return;

    const socket = getSocket();
    socket.emit('join:doctor', bookedAppointment.doctorId);

    const handleQueueUpdated = async () => {
      try {
        const refreshed = await appointmentService.getById(bookedAppointment.id);
        if (refreshed) {
          setBookedAppointment(refreshed);
          setBookedEta(refreshed.eta);

          if (refreshed.status === 'CALLED') {
            setLiveStatusMessage('🚨 ATTENTION: Your token has been CALLED! Please proceed to the doctor consultation room.');
          } else if (refreshed.status === 'IN_CONSULTATION') {
            setLiveStatusMessage('🩺 You are currently IN CONSULTATION with the doctor.');
          } else if (refreshed.status === 'COMPLETED') {
            setLiveStatusMessage('✅ Consultation COMPLETED. Thank you for visiting.');
          }
        }
      } catch (e) {
        console.error('Failed to refresh booked token:', e);
      }
    };

    socket.on('queue:updated', handleQueueUpdated);

    return () => {
      socket.off('queue:updated', handleQueueUpdated);
    };
  }, [bookedAppointment?.id]);

  const handleBookingSubmit = async (formData) => {
    try {
      setBookingLoading(true);
      const res = await appointmentService.bookOnline(formData);
      setBookedAppointment(res.appointment);
      setBookedEta(res.eta);
      window.scrollTo({ top: 0, behavior: 'smooth' });
    } catch (err) {
      alert(err.message || 'Failed to book appointment');
    } finally {
      setBookingLoading(false);
    }
  };

  const handleBookAnother = () => {
    setBookedAppointment(null);
    setBookedEta(null);
    setLiveStatusMessage('');
  };

  return (
    <Layout>
      <div className="max-w-4xl mx-auto space-y-6">
        {/* Banner */}
        <div className="bg-gradient-to-r from-teal-700 via-teal-800 to-slate-900 rounded-2xl p-6 sm:p-8 text-white shadow-md relative overflow-hidden">
          <div className="relative z-10 max-w-xl">
            <span className="text-xs uppercase font-bold tracking-widest text-teal-300 bg-teal-900/60 px-3 py-1 rounded-full border border-teal-400/20">
              Instant Online OPD Booking
            </span>
            <h1 className="text-2xl sm:text-3xl font-extrabold tracking-tight mt-3">
              Get Your Hospital Queue Token
            </h1>
            <p className="text-sm text-teal-100/90 mt-2">
              Skip waiting room congestion. Book your appointment slot online, receive a real-time token, and monitor queue movements live.
            </p>
          </div>
        </div>

        {/* Live Token Confirmation View */}
        {bookedAppointment ? (
          <div className="space-y-6">
            {liveStatusMessage && (
              <div className="p-4 rounded-xl bg-teal-50 border border-teal-300 text-teal-900 text-sm font-semibold flex items-center gap-3 animate-pulse">
                <CheckCircle2 className="w-5 h-5 text-teal-600 shrink-0" />
                <span>{liveStatusMessage}</span>
              </div>
            )}

            <div className="flex flex-col md:flex-row gap-6 items-start">
              {/* Token Card */}
              <div className="w-full md:w-1/2 flex justify-center">
                <TokenCard appointment={bookedAppointment} eta={bookedEta} showPrint={true} />
              </div>

              {/* Live Instructions */}
              <div className="w-full md:w-1/2 bg-white rounded-2xl border border-slate-200 p-6 space-y-4">
                <h3 className="text-base font-bold text-slate-800 flex items-center gap-2">
                  <RefreshCw className="w-4 h-4 text-teal-600 animate-spin" /> Live Queue Tracking Active
                </h3>
                <p className="text-xs text-slate-600 leading-relaxed">
                  This page updates automatically when the doctor calls patients. You do not need to refresh your browser. Keep this screen open on your phone.
                </p>

                <div className="space-y-2 pt-2 text-xs">
                  <div className="p-3 bg-slate-50 rounded-lg border border-slate-100 flex items-start gap-2">
                    <span className="font-bold text-teal-700">1.</span>
                    <span>Arrive at the waiting lounge 10 minutes before your approx. call time.</span>
                  </div>
                  <div className="p-3 bg-slate-50 rounded-lg border border-slate-100 flex items-start gap-2">
                    <span className="font-bold text-teal-700">2.</span>
                    <span>Watch the overhead TV screens or this page for your token number.</span>
                  </div>
                  <div className="p-3 bg-slate-50 rounded-lg border border-slate-100 flex items-start gap-2">
                    <span className="font-bold text-teal-700">3.</span>
                    <span>When your token turns "CALLED", proceed directly into the doctor's cabin.</span>
                  </div>
                </div>

                <button
                  onClick={handleBookAnother}
                  className="w-full mt-4 py-2.5 bg-slate-100 hover:bg-slate-200 text-slate-800 font-semibold rounded-lg text-xs transition"
                >
                  Book Another Appointment
                </button>
              </div>
            </div>
          </div>
        ) : (
          /* Booking Form & Doctor Cards */
          <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
            {/* Left 2 Cols: Booking Form */}
            <div className="md:col-span-2 bg-white rounded-2xl border border-slate-200 p-6 shadow-sm">
              <h2 className="text-lg font-bold text-slate-800 mb-1">Patient Details</h2>
              <p className="text-xs text-slate-500 mb-5">
                Enter patient contact details to generate an atomic token and estimated consultation time.
              </p>

              {loadingDoctors ? (
                <div className="py-12 text-center text-sm text-slate-400">Loading doctor directory...</div>
              ) : (
                <PatientForm
                  doctors={doctors}
                  defaultDoctorId={selectedDoctorId}
                  onSubmit={handleBookingSubmit}
                  loading={bookingLoading}
                  isOffline={false}
                />
              )}
            </div>

            {/* Right Col: Doctor Directory Preview */}
            <div className="space-y-4">
              <h3 className="text-sm font-bold text-slate-800 uppercase tracking-wider">
                Available Doctors Today
              </h3>

              {doctors.map((doc) => (
                <div
                  key={doc.id}
                  onClick={() => setSelectedDoctorId(doc.id)}
                  className={`p-4 rounded-xl border transition cursor-pointer text-sm ${
                    selectedDoctorId === doc.id
                      ? 'bg-teal-50/70 border-teal-500 ring-1 ring-teal-500'
                      : 'bg-white border-slate-200 hover:border-slate-300'
                  }`}
                >
                  <div className="flex items-start justify-between">
                    <div>
                      <h4 className="font-bold text-slate-800 flex items-center gap-1.5">
                        <Stethoscope className="w-4 h-4 text-teal-600" />
                        {doc.name}
                      </h4>
                      <p className="text-xs text-slate-500 mt-0.5">{doc.specialization}</p>
                      <span className="inline-block text-[11px] font-medium text-teal-700 bg-teal-100/60 px-2 py-0.5 rounded mt-2">
                        {doc.department?.name}
                      </span>
                    </div>
                  </div>

                  <div className="mt-3 pt-2 border-t border-slate-100 flex items-center justify-between text-[11px] text-slate-400">
                    <span className="flex items-center gap-1">
                      <Clock className="w-3.5 h-3.5" /> ~{doc.avgConsultationMinutes} min/patient
                    </span>
                    <span className="font-semibold text-teal-600">Select</span>
                  </div>
                </div>
              ))}
            </div>
          </div>
        )}
      </div>
    </Layout>
  );
};

export default PatientBooking;
