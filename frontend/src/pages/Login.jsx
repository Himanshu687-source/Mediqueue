import React, { useState } from 'react';
import { useNavigate, useLocation } from 'react-router-dom';
import { useAuth } from '../contexts/AuthContext';
import { Activity, Lock, Mail, ArrowRight, Shield, Users, Stethoscope, AlertCircle } from 'lucide-react';

const Login = () => {
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [error, setError] = useState('');
  const [loading, setLoading] = useState(false);

  const { login, getRedirectPathForRole } = useAuth();
  const navigate = useNavigate();
  const location = useLocation();

  const handleLoginSubmit = async (e) => {
    e?.preventDefault();
    setError('');
    setLoading(true);

    try {
      const loggedUser = await login(email, password);
      const destination = location.state?.from?.pathname || getRedirectPathForRole(loggedUser.role);
      navigate(destination, { replace: true });
    } catch (err) {
      setError(err.message || 'Invalid credentials');
    } finally {
      setLoading(false);
    }
  };

  const handleQuickLogin = (demoEmail, demoPassword) => {
    setEmail(demoEmail);
    setPassword(demoPassword);
    setError('');
  };

  return (
    <div className="min-h-screen bg-slate-900 flex flex-col justify-center py-12 sm:px-6 lg:px-8">
      <div className="sm:mx-auto sm:w-full sm:max-w-md text-center">
        {/* Brand Icon */}
        <div className="w-12 h-12 rounded-2xl bg-teal-500 mx-auto flex items-center justify-center text-slate-900 shadow-lg shadow-teal-500/20 mb-3">
          <Activity className="w-7 h-7 stroke-[2.5]" />
        </div>
        <h2 className="text-2xl font-black text-white tracking-tight">MediQueue Staff Portal</h2>
        <p className="text-xs text-slate-400 mt-1">
          Hospital Outpatient Department (OPD) SaaS Management
        </p>
      </div>

      <div className="mt-8 sm:mx-auto sm:w-full sm:max-w-md">
        <div className="bg-slate-800 border border-slate-700 py-8 px-4 shadow-xl sm:rounded-2xl sm:px-10">
          {error && (
            <div className="mb-4 p-3 rounded-lg bg-rose-500/10 border border-rose-500/30 text-rose-400 text-xs flex items-center gap-2">
              <AlertCircle className="w-4 h-4 shrink-0" />
              <span>{error}</span>
            </div>
          )}

          <form onSubmit={handleLoginSubmit} className="space-y-4">
            <div>
              <label className="block text-xs font-semibold text-slate-300 uppercase tracking-wider mb-1">
                Email Address
              </label>
              <div className="relative">
                <Mail className="w-4 h-4 text-slate-400 absolute left-3 top-3 pointer-events-none" />
                <input
                  type="email"
                  required
                  value={email}
                  onChange={(e) => setEmail(e.target.value)}
                  placeholder="name@mediqueue.com"
                  className="w-full pl-9 pr-3 py-2.5 bg-slate-900/80 border border-slate-700 rounded-lg text-sm text-white placeholder-slate-500 focus:outline-none focus:ring-2 focus:ring-teal-500 focus:border-transparent transition"
                />
              </div>
            </div>

            <div>
              <label className="block text-xs font-semibold text-slate-300 uppercase tracking-wider mb-1">
                Password
              </label>
              <div className="relative">
                <Lock className="w-4 h-4 text-slate-400 absolute left-3 top-3 pointer-events-none" />
                <input
                  type="password"
                  required
                  value={password}
                  onChange={(e) => setPassword(e.target.value)}
                  placeholder="••••••••"
                  className="w-full pl-9 pr-3 py-2.5 bg-slate-900/80 border border-slate-700 rounded-lg text-sm text-white placeholder-slate-500 focus:outline-none focus:ring-2 focus:ring-teal-500 focus:border-transparent transition"
                />
              </div>
            </div>

            <button
              type="submit"
              disabled={loading}
              className="w-full mt-2 py-2.5 px-4 bg-teal-500 hover:bg-teal-400 text-slate-950 font-bold rounded-lg text-sm transition shadow-lg shadow-teal-500/20 flex items-center justify-center gap-2 disabled:opacity-50"
            >
              {loading ? 'Authenticating...' : 'Sign In'}
              <ArrowRight className="w-4 h-4" />
            </button>
          </form>

          {/* Quick Demo Logins Section */}
          <div className="mt-8 pt-6 border-t border-slate-700">
            <p className="text-[11px] font-semibold text-slate-400 uppercase tracking-wider text-center mb-3">
              One-Click Demo Accounts
            </p>
            <div className="grid grid-cols-2 gap-2 text-xs">
              <button
                type="button"
                onClick={() => handleQuickLogin('admin@mediqueue.com', 'Admin@123')}
                className="p-2 bg-slate-900/60 hover:bg-slate-700 border border-slate-700 rounded-lg text-slate-300 text-left transition flex items-center gap-2"
              >
                <Shield className="w-3.5 h-3.5 text-amber-400 shrink-0" />
                <span className="truncate">Admin</span>
              </button>

              <button
                type="button"
                onClick={() => handleQuickLogin('reception@mediqueue.com', 'Reception@123')}
                className="p-2 bg-slate-900/60 hover:bg-slate-700 border border-slate-700 rounded-lg text-slate-300 text-left transition flex items-center gap-2"
              >
                <Users className="w-3.5 h-3.5 text-teal-400 shrink-0" />
                <span className="truncate">Receptionist</span>
              </button>

              <button
                type="button"
                onClick={() => handleQuickLogin('dr.jenkins@mediqueue.com', 'Doctor@123')}
                className="p-2 bg-slate-900/60 hover:bg-slate-700 border border-slate-700 rounded-lg text-slate-300 text-left transition flex items-center gap-2"
              >
                <Stethoscope className="w-3.5 h-3.5 text-blue-400 shrink-0" />
                <span className="truncate">Dr. Jenkins</span>
              </button>

              <button
                type="button"
                onClick={() => handleQuickLogin('dr.kumar@mediqueue.com', 'Doctor@123')}
                className="p-2 bg-slate-900/60 hover:bg-slate-700 border border-slate-700 rounded-lg text-slate-300 text-left transition flex items-center gap-2"
              >
                <Stethoscope className="w-3.5 h-3.5 text-emerald-400 shrink-0" />
                <span className="truncate">Dr. Kumar</span>
              </button>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
};

export default Login;
