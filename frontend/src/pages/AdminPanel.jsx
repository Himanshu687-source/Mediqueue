import React, { useState, useEffect } from 'react';
import Layout from '../components/Layout';
import { doctorService } from '../services/doctor.service';
import { authService } from '../services/auth.service';
import {
  Shield,
  Building2,
  FolderTree,
  Stethoscope,
  UserCheck,
  BarChart3,
  Plus,
  Trash2,
  CheckCircle,
  Loader2,
  Calendar,
} from 'lucide-react';

const AdminPanel = () => {
  const [activeTab, setActiveTab] = useState('analytics'); // analytics | hospitals | departments | doctors | staff
  const [hospitals, setHospitals] = useState([]);
  const [departments, setDepartments] = useState([]);
  const [doctors, setDoctors] = useState([]);
  const [analytics, setAnalytics] = useState(null);
  const [loading, setLoading] = useState(true);

  // Forms states
  const [hospitalForm, setHospitalForm] = useState({ name: '', address: '', phone: '' });
  const [departmentForm, setDepartmentForm] = useState({ name: '', hospitalId: '' });
  const [doctorForm, setDoctorForm] = useState({
    name: '',
    specialization: '',
    departmentId: '',
    hospitalId: '',
    avgConsultationMinutes: 10,
  });
  const [userForm, setUserForm] = useState({
    email: '',
    password: '',
    role: 'RECEPTIONIST',
    hospitalId: '',
    doctorId: '',
  });

  const [notification, setNotification] = useState('');

  const showNotification = (msg) => {
    setNotification(msg);
    setTimeout(() => setNotification(''), 4000);
  };

  const loadData = async () => {
    try {
      setLoading(true);
      const [hosp, dept, docs, anal] = await Promise.all([
        doctorService.getHospitals(),
        doctorService.getDepartments(),
        doctorService.getAll(),
        doctorService.getDailyAnalytics(),
      ]);

      setHospitals(hosp || []);
      setDepartments(dept || []);
      setDoctors(docs || []);
      setAnalytics(anal || null);

      if (hosp?.length > 0) {
        setDepartmentForm((prev) => ({ ...prev, hospitalId: prev.hospitalId || hosp[0].id }));
        setDoctorForm((prev) => ({ ...prev, hospitalId: prev.hospitalId || hosp[0].id }));
        setUserForm((prev) => ({ ...prev, hospitalId: prev.hospitalId || hosp[0].id }));
      }
      if (dept?.length > 0) {
        setDoctorForm((prev) => ({ ...prev, departmentId: prev.departmentId || dept[0].id }));
      }
    } catch (err) {
      console.error('Failed to load admin data:', err);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    loadData();
  }, []);

  // Form Handlers
  const handleCreateHospital = async (e) => {
    e.preventDefault();
    try {
      await doctorService.createHospital(hospitalForm);
      setHospitalForm({ name: '', address: '', phone: '' });
      showNotification('Hospital created successfully');
      loadData();
    } catch (err) {
      alert(err.message);
    }
  };

  const handleCreateDepartment = async (e) => {
    e.preventDefault();
    try {
      await doctorService.createDepartment(departmentForm);
      setDepartmentForm({ name: '', hospitalId: hospitals[0]?.id || '' });
      showNotification('Department created successfully');
      loadData();
    } catch (err) {
      alert(err.message);
    }
  };

  const handleCreateDoctor = async (e) => {
    e.preventDefault();
    try {
      await doctorService.create(doctorForm);
      setDoctorForm({
        name: '',
        specialization: '',
        departmentId: departments[0]?.id || '',
        hospitalId: hospitals[0]?.id || '',
        avgConsultationMinutes: 10,
      });
      showNotification('Doctor created successfully');
      loadData();
    } catch (err) {
      alert(err.message);
    }
  };

  const handleCreateUser = async (e) => {
    e.preventDefault();
    try {
      await authService.register(userForm);
      setUserForm({
        email: '',
        password: '',
        role: 'RECEPTIONIST',
        hospitalId: hospitals[0]?.id || '',
        doctorId: '',
      });
      showNotification('Staff user account created successfully');
    } catch (err) {
      alert(err.message);
    }
  };

  const handleDeleteDoctor = async (id) => {
    if (confirm('Delete this doctor?')) {
      try {
        await doctorService.delete(id);
        showNotification('Doctor deleted');
        loadData();
      } catch (err) {
        alert(err.message);
      }
    }
  };

  return (
    <Layout>
      <div className="space-y-6">
        {/* Header */}
        <div className="bg-white p-5 rounded-2xl border border-slate-200 shadow-sm flex flex-col sm:flex-row sm:items-center justify-between gap-4">
          <div>
            <span className="text-xs font-bold text-amber-600 uppercase tracking-wider flex items-center gap-1.5">
              <Shield className="w-4 h-4" /> System Administrator
            </span>
            <h1 className="text-xl sm:text-2xl font-black text-slate-900 mt-1">
              MediQueue Administration Panel
            </h1>
          </div>

          {notification && (
            <div className="p-2.5 px-4 bg-emerald-50 border border-emerald-200 text-emerald-800 text-xs font-semibold rounded-xl flex items-center gap-2">
              <CheckCircle className="w-4 h-4 text-emerald-600" />
              {notification}
            </div>
          )}
        </div>

        {/* Tab Navigation */}
        <div className="flex flex-wrap gap-2 border-b border-slate-200 pb-2">
          {[
            { key: 'analytics', label: 'Daily Analytics', icon: BarChart3 },
            { key: 'doctors', label: 'Doctors', icon: Stethoscope },
            { key: 'departments', label: 'Departments', icon: FolderTree },
            { key: 'hospitals', label: 'Hospitals', icon: Building2 },
            { key: 'staff', label: 'Staff Accounts', icon: UserCheck },
          ].map((tab) => {
            const Icon = tab.icon;
            return (
              <button
                key={tab.key}
                onClick={() => setActiveTab(tab.key)}
                className={`flex items-center gap-2 px-4 py-2.5 rounded-xl text-xs font-bold transition ${
                  activeTab === tab.key
                    ? 'bg-slate-900 text-white shadow'
                    : 'bg-white hover:bg-slate-100 text-slate-600 border border-slate-200'
                }`}
              >
                <Icon className="w-4 h-4" />
                {tab.label}
              </button>
            );
          })}
        </div>

        {/* Tab 1: Daily Analytics */}
        {activeTab === 'analytics' && analytics && (
          <div className="space-y-6">
            {/* Top Metric Cards */}
            <div className="grid grid-cols-2 md:grid-cols-4 gap-4">
              <div className="bg-white p-4 rounded-xl border border-slate-200 shadow-sm">
                <p className="text-xs font-medium text-slate-500 uppercase">Total Tokens Today</p>
                <p className="text-3xl font-black text-slate-900 mt-1">
                  {analytics.summary.totalTokens}
                </p>
              </div>

              <div className="bg-white p-4 rounded-xl border border-slate-200 shadow-sm">
                <p className="text-xs font-medium text-slate-500 uppercase">Consultations Completed</p>
                <p className="text-3xl font-black text-emerald-600 mt-1">
                  {analytics.summary.completed}
                </p>
              </div>

              <div className="bg-white p-4 rounded-xl border border-slate-200 shadow-sm">
                <p className="text-xs font-medium text-slate-500 uppercase">Active In Queue</p>
                <p className="text-3xl font-black text-amber-600 mt-1">
                  {analytics.summary.waiting}
                </p>
              </div>

              <div className="bg-white p-4 rounded-xl border border-slate-200 shadow-sm">
                <p className="text-xs font-medium text-slate-500 uppercase">Completion Rate</p>
                <p className="text-3xl font-black text-teal-600 mt-1">
                  {analytics.summary.completionRate}
                </p>
              </div>
            </div>

            {/* Channels & Breakdown */}
            <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
              {/* Channel Distribution */}
              <div className="bg-white p-5 rounded-2xl border border-slate-200 shadow-sm">
                <h3 className="text-sm font-bold text-slate-800 mb-3">Booking Channel Distribution</h3>
                <div className="space-y-3">
                  <div>
                    <div className="flex justify-between text-xs font-semibold mb-1">
                      <span>Online Portal Bookings</span>
                      <span className="text-indigo-600">{analytics.sources.online} Tokens</span>
                    </div>
                    <div className="w-full bg-slate-100 rounded-full h-2.5">
                      <div
                        className="bg-indigo-600 h-2.5 rounded-full"
                        style={{
                          width: `${
                            analytics.summary.totalTokens > 0
                              ? (analytics.sources.online / analytics.summary.totalTokens) * 100
                              : 0
                          }%`,
                        }}
                      />
                    </div>
                  </div>

                  <div>
                    <div className="flex justify-between text-xs font-semibold mb-1">
                      <span>Reception Walk-In Tokens</span>
                      <span className="text-teal-600">{analytics.sources.offline} Tokens</span>
                    </div>
                    <div className="w-full bg-slate-100 rounded-full h-2.5">
                      <div
                        className="bg-teal-600 h-2.5 rounded-full"
                        style={{
                          width: `${
                            analytics.summary.totalTokens > 0
                              ? (analytics.sources.offline / analytics.summary.totalTokens) * 100
                              : 0
                          }%`,
                        }}
                      />
                    </div>
                  </div>
                </div>
              </div>

              {/* Status Breakdown */}
              <div className="bg-white p-5 rounded-2xl border border-slate-200 shadow-sm">
                <h3 className="text-sm font-bold text-slate-800 mb-3">Queue Status Breakdown</h3>
                <div className="grid grid-cols-2 gap-3 text-xs">
                  <div className="p-3 bg-blue-50 text-blue-800 rounded-xl">
                    <p className="text-slate-500">In Consultation</p>
                    <p className="text-xl font-bold">{analytics.summary.inConsultation}</p>
                  </div>
                  <div className="p-3 bg-amber-50 text-amber-800 rounded-xl">
                    <p className="text-slate-500">Waiting</p>
                    <p className="text-xl font-bold">{analytics.summary.waiting}</p>
                  </div>
                  <div className="p-3 bg-slate-100 text-slate-700 rounded-xl">
                    <p className="text-slate-500">Skipped / No Show</p>
                    <p className="text-xl font-bold">{analytics.summary.skipped}</p>
                  </div>
                  <div className="p-3 bg-rose-50 text-rose-800 rounded-xl">
                    <p className="text-slate-500">Cancelled</p>
                    <p className="text-xl font-bold">{analytics.summary.cancelled}</p>
                  </div>
                </div>
              </div>
            </div>

            {/* Doctor Performance Table */}
            <div className="bg-white rounded-2xl border border-slate-200 shadow-sm overflow-hidden">
              <div className="p-4 border-b border-slate-100 font-bold text-sm text-slate-800">
                Doctor OPD Queue Throughput Today
              </div>
              <div className="overflow-x-auto">
                <table className="w-full text-left text-xs">
                  <thead className="bg-slate-50 uppercase text-slate-500">
                    <tr>
                      <th className="p-3">Doctor</th>
                      <th className="p-3">Specialization</th>
                      <th className="p-3">Total Tokens</th>
                      <th className="p-3">Completed</th>
                      <th className="p-3">Waiting</th>
                      <th className="p-3">Skipped</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-slate-100">
                    {analytics.doctors.map((d) => (
                      <tr key={d.doctorId}>
                        <td className="p-3 font-bold text-slate-900">{d.doctorName}</td>
                        <td className="p-3 text-slate-500">{d.specialization}</td>
                        <td className="p-3 font-bold font-mono">{d.total}</td>
                        <td className="p-3 text-emerald-600 font-bold">{d.completed}</td>
                        <td className="p-3 text-amber-600 font-bold">{d.waiting}</td>
                        <td className="p-3 text-slate-500">{d.skipped}</td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            </div>
          </div>
        )}

        {/* Tab 2: Doctors Management */}
        {activeTab === 'doctors' && (
          <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
            <div className="bg-white p-5 rounded-2xl border border-slate-200 shadow-sm h-fit">
              <h3 className="text-sm font-bold text-slate-800 mb-3 flex items-center gap-1.5">
                <Plus className="w-4 h-4 text-teal-600" /> Onboard New Doctor
              </h3>
              <form onSubmit={handleCreateDoctor} className="space-y-3 text-xs">
                <div>
                  <label className="font-semibold text-slate-700">Full Name</label>
                  <input
                    type="text"
                    required
                    value={doctorForm.name}
                    onChange={(e) => setDoctorForm({ ...doctorForm, name: e.target.value })}
                    placeholder="Dr. John Doe"
                    className="w-full mt-1 p-2 border rounded-lg"
                  />
                </div>
                <div>
                  <label className="font-semibold text-slate-700">Specialization</label>
                  <input
                    type="text"
                    required
                    value={doctorForm.specialization}
                    onChange={(e) => setDoctorForm({ ...doctorForm, specialization: e.target.value })}
                    placeholder="Pediatrician"
                    className="w-full mt-1 p-2 border rounded-lg"
                  />
                </div>
                <div>
                  <label className="font-semibold text-slate-700">Department</label>
                  <select
                    value={doctorForm.departmentId}
                    onChange={(e) => setDoctorForm({ ...doctorForm, departmentId: e.target.value })}
                    className="w-full mt-1 p-2 border rounded-lg bg-white"
                  >
                    {departments.map((dept) => (
                      <option key={dept.id} value={dept.id}>{dept.name}</option>
                    ))}
                  </select>
                </div>
                <div>
                  <label className="font-semibold text-slate-700">Hospital</label>
                  <select
                    value={doctorForm.hospitalId}
                    onChange={(e) => setDoctorForm({ ...doctorForm, hospitalId: e.target.value })}
                    className="w-full mt-1 p-2 border rounded-lg bg-white"
                  >
                    {hospitals.map((h) => (
                      <option key={h.id} value={h.id}>{h.name}</option>
                    ))}
                  </select>
                </div>
                <div>
                  <label className="font-semibold text-slate-700">Avg Consultation (Minutes)</label>
                  <input
                    type="number"
                    min="1"
                    value={doctorForm.avgConsultationMinutes}
                    onChange={(e) => setDoctorForm({ ...doctorForm, avgConsultationMinutes: e.target.value })}
                    className="w-full mt-1 p-2 border rounded-lg"
                  />
                </div>
                <button
                  type="submit"
                  className="w-full py-2.5 bg-teal-600 hover:bg-teal-700 text-white font-bold rounded-lg mt-2"
                >
                  Create Doctor
                </button>
              </form>
            </div>

            <div className="md:col-span-2 bg-white rounded-2xl border border-slate-200 shadow-sm p-5">
              <h3 className="text-sm font-bold text-slate-800 mb-3">Registered Doctors ({doctors.length})</h3>
              <div className="divide-y divide-slate-100">
                {doctors.map((doc) => (
                  <div key={doc.id} className="py-3 flex items-center justify-between text-xs">
                    <div>
                      <h4 className="font-bold text-slate-800 text-sm">{doc.name}</h4>
                      <p className="text-slate-500">{doc.specialization} • {doc.department?.name}</p>
                      <p className="text-teal-600 mt-0.5">~{doc.avgConsultationMinutes} mins/patient</p>
                    </div>
                    <button
                      onClick={() => handleDeleteDoctor(doc.id)}
                      className="p-2 text-rose-500 hover:bg-rose-50 rounded-lg"
                      title="Delete Doctor"
                    >
                      <Trash2 className="w-4 h-4" />
                    </button>
                  </div>
                ))}
              </div>
            </div>
          </div>
        )}

        {/* Tab 3: Departments */}
        {activeTab === 'departments' && (
          <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
            <div className="bg-white p-5 rounded-2xl border border-slate-200 shadow-sm h-fit">
              <h3 className="text-sm font-bold text-slate-800 mb-3 flex items-center gap-1.5">
                <Plus className="w-4 h-4 text-teal-600" /> Add Department
              </h3>
              <form onSubmit={handleCreateDepartment} className="space-y-3 text-xs">
                <div>
                  <label className="font-semibold text-slate-700">Department Name</label>
                  <input
                    type="text"
                    required
                    value={departmentForm.name}
                    onChange={(e) => setDepartmentForm({ ...departmentForm, name: e.target.value })}
                    placeholder="e.g. Neurology"
                    className="w-full mt-1 p-2 border rounded-lg"
                  />
                </div>
                <div>
                  <label className="font-semibold text-slate-700">Hospital</label>
                  <select
                    value={departmentForm.hospitalId}
                    onChange={(e) => setDepartmentForm({ ...departmentForm, hospitalId: e.target.value })}
                    className="w-full mt-1 p-2 border rounded-lg bg-white"
                  >
                    {hospitals.map((h) => (
                      <option key={h.id} value={h.id}>{h.name}</option>
                    ))}
                  </select>
                </div>
                <button
                  type="submit"
                  className="w-full py-2.5 bg-teal-600 hover:bg-teal-700 text-white font-bold rounded-lg mt-2"
                >
                  Create Department
                </button>
              </form>
            </div>

            <div className="md:col-span-2 bg-white rounded-2xl border border-slate-200 shadow-sm p-5">
              <h3 className="text-sm font-bold text-slate-800 mb-3">Departments ({departments.length})</h3>
              <div className="divide-y divide-slate-100">
                {departments.map((dept) => (
                  <div key={dept.id} className="py-3 flex items-center justify-between text-xs">
                    <div>
                      <h4 className="font-bold text-slate-800 text-sm">{dept.name}</h4>
                      <p className="text-slate-500">{dept.hospital?.name} • {dept.doctors?.length || 0} Doctors</p>
                    </div>
                  </div>
                ))}
              </div>
            </div>
          </div>
        )}

        {/* Tab 4: Hospitals */}
        {activeTab === 'hospitals' && (
          <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
            <div className="bg-white p-5 rounded-2xl border border-slate-200 shadow-sm h-fit">
              <h3 className="text-sm font-bold text-slate-800 mb-3 flex items-center gap-1.5">
                <Plus className="w-4 h-4 text-teal-600" /> Add Hospital
              </h3>
              <form onSubmit={handleCreateHospital} className="space-y-3 text-xs">
                <div>
                  <label className="font-semibold text-slate-700">Hospital Name</label>
                  <input
                    type="text"
                    required
                    value={hospitalForm.name}
                    onChange={(e) => setHospitalForm({ ...hospitalForm, name: e.target.value })}
                    placeholder="St. Jude Medical Center"
                    className="w-full mt-1 p-2 border rounded-lg"
                  />
                </div>
                <div>
                  <label className="font-semibold text-slate-700">Address</label>
                  <input
                    type="text"
                    required
                    value={hospitalForm.address}
                    onChange={(e) => setHospitalForm({ ...hospitalForm, address: e.target.value })}
                    placeholder="123 Health Ave, Metro City"
                    className="w-full mt-1 p-2 border rounded-lg"
                  />
                </div>
                <div>
                  <label className="font-semibold text-slate-700">Phone</label>
                  <input
                    type="text"
                    required
                    value={hospitalForm.phone}
                    onChange={(e) => setHospitalForm({ ...hospitalForm, phone: e.target.value })}
                    placeholder="+1 800 555 1234"
                    className="w-full mt-1 p-2 border rounded-lg"
                  />
                </div>
                <button
                  type="submit"
                  className="w-full py-2.5 bg-teal-600 hover:bg-teal-700 text-white font-bold rounded-lg mt-2"
                >
                  Create Hospital
                </button>
              </form>
            </div>

            <div className="md:col-span-2 bg-white rounded-2xl border border-slate-200 shadow-sm p-5">
              <h3 className="text-sm font-bold text-slate-800 mb-3">Hospitals ({hospitals.length})</h3>
              <div className="divide-y divide-slate-100">
                {hospitals.map((h) => (
                  <div key={h.id} className="py-3 flex items-center justify-between text-xs">
                    <div>
                      <h4 className="font-bold text-slate-800 text-sm">{h.name}</h4>
                      <p className="text-slate-500">{h.address}</p>
                      <p className="text-teal-600 mt-0.5">{h.phone}</p>
                    </div>
                  </div>
                ))}
              </div>
            </div>
          </div>
        )}

        {/* Tab 5: Staff Accounts Provisioning */}
        {activeTab === 'staff' && (
          <div className="max-w-xl bg-white p-6 rounded-2xl border border-slate-200 shadow-sm">
            <h3 className="text-sm font-bold text-slate-800 mb-1 flex items-center gap-1.5">
              <UserCheck className="w-4 h-4 text-teal-600" /> Provision Staff User Account
            </h3>
            <p className="text-xs text-slate-500 mb-4">
              Create login credentials for Receptionists, Doctors, or additional Admins.
            </p>

            <form onSubmit={handleCreateUser} className="space-y-3 text-xs">
              <div>
                <label className="font-semibold text-slate-700">Email Address *</label>
                <input
                  type="email"
                  required
                  value={userForm.email}
                  onChange={(e) => setUserForm({ ...userForm, email: e.target.value })}
                  placeholder="staff@mediqueue.com"
                  className="w-full mt-1 p-2.5 border rounded-lg"
                />
              </div>

              <div>
                <label className="font-semibold text-slate-700">Initial Password *</label>
                <input
                  type="password"
                  required
                  value={userForm.password}
                  onChange={(e) => setUserForm({ ...userForm, password: e.target.value })}
                  placeholder="••••••••"
                  className="w-full mt-1 p-2.5 border rounded-lg"
                />
              </div>

              <div>
                <label className="font-semibold text-slate-700">Role *</label>
                <select
                  value={userForm.role}
                  onChange={(e) => setUserForm({ ...userForm, role: e.target.value })}
                  className="w-full mt-1 p-2.5 border rounded-lg bg-white"
                >
                  <option value="RECEPTIONIST">RECEPTIONIST</option>
                  <option value="DOCTOR">DOCTOR</option>
                  <option value="ADMIN">ADMIN</option>
                </select>
              </div>

              {userForm.role === 'DOCTOR' && (
                <div>
                  <label className="font-semibold text-slate-700">Link to Doctor Profile *</label>
                  <select
                    value={userForm.doctorId}
                    onChange={(e) => setUserForm({ ...userForm, doctorId: e.target.value })}
                    className="w-full mt-1 p-2.5 border rounded-lg bg-white"
                  >
                    <option value="">-- Choose Doctor Profile --</option>
                    {doctors.map((d) => (
                      <option key={d.id} value={d.id}>{d.name} ({d.specialization})</option>
                    ))}
                  </select>
                </div>
              )}

              <div>
                <label className="font-semibold text-slate-700">Hospital Facility *</label>
                <select
                  value={userForm.hospitalId}
                  onChange={(e) => setUserForm({ ...userForm, hospitalId: e.target.value })}
                  className="w-full mt-1 p-2.5 border rounded-lg bg-white"
                >
                  {hospitals.map((h) => (
                    <option key={h.id} value={h.id}>{h.name}</option>
                  ))}
                </select>
              </div>

              <button
                type="submit"
                className="w-full py-3 bg-teal-600 hover:bg-teal-700 text-white font-bold rounded-lg text-sm mt-3"
              >
                Create Staff Account
              </button>
            </form>
          </div>
        )}
      </div>
    </Layout>
  );
};

export default AdminPanel;
