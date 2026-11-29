import React, { useState, useEffect } from 'react';
import { User, Phone, Calendar, Stethoscope, Search, Loader2 } from 'lucide-react';
import api from '../lib/axios';

const PatientForm = ({
  doctors = [],
  onSubmit,
  loading = false,
  isOffline = false,
  defaultDoctorId = '',
}) => {
  const [formData, setFormData] = useState({
    name: '',
    phone: '',
    age: '',
    gender: 'Male',
    doctorId: defaultDoctorId,
    appointmentDate: new Date().toISOString().split('T')[0],
  });

  const [searchingPhone, setSearchingPhone] = useState(false);
  const [patientFoundMessage, setPatientFoundMessage] = useState('');

  useEffect(() => {
    if (defaultDoctorId) {
      setFormData((prev) => ({ ...prev, doctorId: defaultDoctorId }));
    }
  }, [defaultDoctorId]);

  // Auto-search existing patient when 10 digits are typed
  const handlePhoneChange = async (e) => {
    const phone = e.target.value.replace(/\D/g, '');
    setFormData((prev) => ({ ...prev, phone }));

    if (phone.length >= 10) {
      try {
        setSearchingPhone(true);
        const res = await api.get(`/patients/search?phone=${phone}`);
        if (res.data) {
          setFormData((prev) => ({
            ...prev,
            name: res.data.name || prev.name,
            age: res.data.age ? String(res.data.age) : prev.age,
            gender: res.data.gender || prev.gender,
          }));
          setPatientFoundMessage(`Existing patient found: ${res.data.name}`);
        } else {
          setPatientFoundMessage('');
        }
      } catch (err) {
        // Patient doesn't exist yet, ignore
        setPatientFoundMessage('');
      } finally {
        setSearchingPhone(false);
      }
    } else {
      setPatientFoundMessage('');
    }
  };

  const handleChange = (e) => {
    const { name, value } = e.target;
    setFormData((prev) => ({ ...prev, [name]: value }));
  };

  const handleSubmit = (e) => {
    e.preventDefault();
    if (!formData.doctorId) {
      alert('Please select a doctor');
      return;
    }
    onSubmit({
      patient: {
        name: formData.name,
        phone: formData.phone,
        age: Number(formData.age),
        gender: formData.gender,
      },
      doctorId: formData.doctorId,
      appointmentDate: formData.appointmentDate,
    });
  };

  return (
    <form onSubmit={handleSubmit} className="space-y-4">
      {/* Phone Number with Auto-Lookup */}
      <div>
        <label className="block text-xs font-semibold text-slate-700 uppercase tracking-wider mb-1">
          Phone Number *
        </label>
        <div className="relative">
          <div className="absolute inset-y-0 left-0 pl-3 flex items-center pointer-events-none text-slate-400">
            <Phone className="w-4 h-4" />
          </div>
          <input
            type="tel"
            name="phone"
            required
            maxLength={15}
            value={formData.phone}
            onChange={handlePhoneChange}
            placeholder="e.g. 9876543210"
            className="w-full pl-9 pr-10 py-2.5 bg-white border border-slate-300 rounded-lg text-sm focus:outline-none focus:ring-2 focus:ring-teal-500 focus:border-transparent transition"
          />
          {searchingPhone && (
            <div className="absolute inset-y-0 right-0 pr-3 flex items-center">
              <Loader2 className="w-4 h-4 text-teal-600 animate-spin" />
            </div>
          )}
        </div>
        {patientFoundMessage && (
          <p className="text-xs text-emerald-600 font-medium mt-1 flex items-center gap-1">
            ✓ {patientFoundMessage}
          </p>
        )}
      </div>

      {/* Patient Name */}
      <div>
        <label className="block text-xs font-semibold text-slate-700 uppercase tracking-wider mb-1">
          Full Name *
        </label>
        <div className="relative">
          <div className="absolute inset-y-0 left-0 pl-3 flex items-center pointer-events-none text-slate-400">
            <User className="w-4 h-4" />
          </div>
          <input
            type="text"
            name="name"
            required
            value={formData.name}
            onChange={handleChange}
            placeholder="Patient full name"
            className="w-full pl-9 pr-3 py-2.5 bg-white border border-slate-300 rounded-lg text-sm focus:outline-none focus:ring-2 focus:ring-teal-500 focus:border-transparent transition"
          />
        </div>
      </div>

      {/* Age & Gender */}
      <div className="grid grid-cols-2 gap-3">
        <div>
          <label className="block text-xs font-semibold text-slate-700 uppercase tracking-wider mb-1">
            Age (Years) *
          </label>
          <input
            type="number"
            name="age"
            required
            min={0}
            max={120}
            value={formData.age}
            onChange={handleChange}
            placeholder="e.g. 35"
            className="w-full px-3 py-2.5 bg-white border border-slate-300 rounded-lg text-sm focus:outline-none focus:ring-2 focus:ring-teal-500 focus:border-transparent transition"
          />
        </div>

        <div>
          <label className="block text-xs font-semibold text-slate-700 uppercase tracking-wider mb-1">
            Gender *
          </label>
          <select
            name="gender"
            value={formData.gender}
            onChange={handleChange}
            className="w-full px-3 py-2.5 bg-white border border-slate-300 rounded-lg text-sm focus:outline-none focus:ring-2 focus:ring-teal-500 focus:border-transparent transition"
          >
            <option value="Male">Male</option>
            <option value="Female">Female</option>
            <option value="Other">Other</option>
          </select>
        </div>
      </div>

      {/* Doctor Selection */}
      <div>
        <label className="block text-xs font-semibold text-slate-700 uppercase tracking-wider mb-1">
          Consulting Doctor *
        </label>
        <div className="relative">
          <div className="absolute inset-y-0 left-0 pl-3 flex items-center pointer-events-none text-slate-400">
            <Stethoscope className="w-4 h-4" />
          </div>
          <select
            name="doctorId"
            required
            value={formData.doctorId}
            onChange={handleChange}
            className="w-full pl-9 pr-3 py-2.5 bg-white border border-slate-300 rounded-lg text-sm focus:outline-none focus:ring-2 focus:ring-teal-500 focus:border-transparent transition"
          >
            <option value="">-- Choose Doctor --</option>
            {doctors.map((doc) => (
              <option key={doc.id} value={doc.id}>
                {doc.name} — {doc.specialization} ({doc.department?.name || 'General'})
              </option>
            ))}
          </select>
        </div>
      </div>

      {/* Appointment Date */}
      <div>
        <label className="block text-xs font-semibold text-slate-700 uppercase tracking-wider mb-1">
          Date *
        </label>
        <div className="relative">
          <div className="absolute inset-y-0 left-0 pl-3 flex items-center pointer-events-none text-slate-400">
            <Calendar className="w-4 h-4" />
          </div>
          <input
            type="date"
            name="appointmentDate"
            required
            value={formData.appointmentDate}
            onChange={handleChange}
            className="w-full pl-9 pr-3 py-2.5 bg-white border border-slate-300 rounded-lg text-sm focus:outline-none focus:ring-2 focus:ring-teal-500 focus:border-transparent transition"
          />
        </div>
      </div>

      {/* Submit Button */}
      <button
        type="submit"
        disabled={loading}
        className="w-full py-3 bg-teal-600 hover:bg-teal-700 text-white font-semibold rounded-lg text-sm transition shadow-sm hover:shadow flex items-center justify-center gap-2 disabled:opacity-50"
      >
        {loading ? (
          <>
            <Loader2 className="w-4 h-4 animate-spin" />
            Generating Token...
          </>
        ) : (
          <>
            {isOffline ? 'Register Walk-In & Issue Token' : 'Book Appointment & Get Token'}
          </>
        )}
      </button>
    </form>
  );
};

export default PatientForm;
