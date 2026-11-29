import React from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { useAuth } from '../contexts/AuthContext';
import {
  Activity,
  LogOut,
  LogIn,
  Tv,
  CalendarPlus,
  Users,
  Shield,
  Stethoscope,
} from 'lucide-react';

const Navbar = () => {
  const { user, isAuthenticated, role, logout } = useAuth();
  const navigate = useNavigate();

  const handleLogout = () => {
    logout();
    navigate('/login');
  };

  return (
    <header className="bg-slate-900 border-b border-slate-800 text-white sticky top-0 z-40">
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 h-16 flex items-center justify-between">
        {/* Brand Logo */}
        <Link to="/" className="flex items-center gap-2.5">
          <div className="w-9 h-9 rounded-xl bg-teal-500 flex items-center justify-center text-slate-900 font-black shadow-md shadow-teal-500/20">
            <Activity className="w-5 h-5 text-slate-900 stroke-[2.5]" />
          </div>
          <div>
            <div className="flex items-center gap-1.5">
              <span className="font-extrabold text-lg tracking-tight text-white">MediQueue</span>
              <span className="w-2 h-2 rounded-full bg-teal-400 animate-pulse" title="System Live" />
            </div>
            <p className="text-[10px] text-teal-400 font-medium tracking-wide -mt-1 uppercase">
              Hospital OPD SaaS
            </p>
          </div>
        </Link>

        {/* Navigation Links */}
        <nav className="hidden md:flex items-center gap-1 text-sm font-medium">
          <Link
            to="/book"
            className="px-3 py-2 rounded-lg text-slate-300 hover:text-white hover:bg-slate-800 transition flex items-center gap-1.5"
          >
            <CalendarPlus className="w-4 h-4 text-teal-400" /> Book Token
          </Link>

          <Link
            to="/display"
            className="px-3 py-2 rounded-lg text-slate-300 hover:text-white hover:bg-slate-800 transition flex items-center gap-1.5"
          >
            <Tv className="w-4 h-4 text-teal-400" /> TV Board
          </Link>

          {isAuthenticated && (
            <>
              {role === 'ADMIN' && (
                <Link
                  to="/admin"
                  className="px-3 py-2 rounded-lg text-slate-300 hover:text-white hover:bg-slate-800 transition flex items-center gap-1.5"
                >
                  <Shield className="w-4 h-4 text-amber-400" /> Admin
                </Link>
              )}

              {(role === 'RECEPTIONIST' || role === 'ADMIN') && (
                <Link
                  to="/reception"
                  className="px-3 py-2 rounded-lg text-slate-300 hover:text-white hover:bg-slate-800 transition flex items-center gap-1.5"
                >
                  <Users className="w-4 h-4 text-teal-400" /> Reception
                </Link>
              )}

              {(role === 'DOCTOR' || role === 'ADMIN') && (
                <Link
                  to="/doctor"
                  className="px-3 py-2 rounded-lg text-slate-300 hover:text-white hover:bg-slate-800 transition flex items-center gap-1.5"
                >
                  <Stethoscope className="w-4 h-4 text-teal-400" /> Doctor Desk
                </Link>
              )}
            </>
          )}
        </nav>

        {/* Right User Bar */}
        <div className="flex items-center gap-3">
          {isAuthenticated ? (
            <div className="flex items-center gap-3">
              <div className="hidden sm:block text-right">
                <p className="text-xs font-semibold text-slate-200">{user?.email}</p>
                <span className="inline-block text-[10px] font-bold uppercase tracking-wider text-teal-400 bg-slate-800 px-2 py-0.5 rounded-full border border-teal-500/20">
                  {role}
                </span>
              </div>
              <button
                onClick={handleLogout}
                className="p-2 text-slate-400 hover:text-white hover:bg-slate-800 rounded-lg transition"
                title="Logout"
              >
                <LogOut className="w-4 h-4" />
              </button>
            </div>
          ) : (
            <Link
              to="/login"
              className="inline-flex items-center gap-2 px-3.5 py-1.5 bg-teal-600 hover:bg-teal-500 text-white rounded-lg text-xs font-semibold transition shadow-sm"
            >
              <LogIn className="w-4 h-4" /> Staff Login
            </Link>
          )}
        </div>
      </div>
    </header>
  );
};

export default Navbar;
