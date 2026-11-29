import React from 'react';
import { Printer, Clock, User, Stethoscope, Hash, Calendar } from 'lucide-react';
import StatusBadge from './StatusBadge';

const TokenCard = ({ appointment, eta, showPrint = true }) => {
  if (!appointment) return null;

  const handlePrint = () => {
    window.print();
  };

  const formattedDate = appointment.appointmentDate
    ? new Date(appointment.appointmentDate).toLocaleDateString('en-US', {
        weekday: 'short',
        year: 'numeric',
        month: 'short',
        day: 'numeric',
      })
    : new Date().toLocaleDateString();

  return (
    <div
      id="printable-token"
      className="bg-white rounded-2xl border border-slate-200 shadow-sm p-6 max-w-md w-full relative overflow-hidden transition-all hover:shadow-md"
    >
      {/* Top Header */}
      <div className="flex items-start justify-between border-b border-slate-100 pb-4 mb-4">
        <div>
          <span className="text-xs font-semibold tracking-wider uppercase text-teal-600 bg-teal-50 px-2.5 py-1 rounded-md">
            {appointment.hospital?.name || 'MediQueue OPD'}
          </span>
          <h3 className="text-lg font-bold text-slate-800 mt-2">OPD Consultation Token</h3>
          <p className="text-xs text-slate-400 flex items-center gap-1 mt-0.5">
            <Calendar className="w-3.5 h-3.5" /> {formattedDate}
          </p>
        </div>
        <StatusBadge status={appointment.status} size="sm" />
      </div>

      {/* Big Token Number */}
      <div className="text-center py-5 bg-gradient-to-b from-teal-50/50 to-transparent rounded-xl my-2 border border-teal-100/50">
        <p className="text-xs uppercase font-semibold text-slate-500 tracking-wider">Your Token Number</p>
        <div className="text-6xl font-black text-teal-700 tracking-tight my-1 font-mono">
          #{appointment.tokenNumber}
        </div>
        <p className="text-xs text-slate-500 font-medium">Source: {appointment.source}</p>
      </div>

      {/* Patient & Doctor Details */}
      <div className="space-y-3 pt-3 text-sm border-t border-slate-100">
        <div className="flex items-center justify-between">
          <span className="text-slate-500 flex items-center gap-2">
            <User className="w-4 h-4 text-slate-400" /> Patient:
          </span>
          <span className="font-semibold text-slate-800">
            {appointment.patient?.name} ({appointment.patient?.age}y / {appointment.patient?.gender})
          </span>
        </div>

        <div className="flex items-center justify-between">
          <span className="text-slate-500 flex items-center gap-2">
            <Stethoscope className="w-4 h-4 text-slate-400" /> Doctor:
          </span>
          <span className="font-semibold text-slate-800 text-right">
            {appointment.doctor?.name}
            <span className="block text-xs font-normal text-slate-500">
              {appointment.doctor?.specialization || appointment.doctor?.department?.name}
            </span>
          </span>
        </div>

        {/* ETA & Queue Position if available */}
        {eta && (
          <div className="bg-slate-50 rounded-lg p-3 mt-4 space-y-2 border border-slate-200">
            <div className="flex items-center justify-between text-xs">
              <span className="text-slate-500 flex items-center gap-1.5">
                <Hash className="w-3.5 h-3.5 text-teal-600" /> Queue Position:
              </span>
              <span className="font-bold text-slate-800">
                {eta.position ? `${eta.position} in line` : 'Up Next'}
              </span>
            </div>

            <div className="flex items-center justify-between text-xs">
              <span className="text-slate-500 flex items-center gap-1.5">
                <Clock className="w-3.5 h-3.5 text-teal-600" /> Estimated Wait:
              </span>
              <span className="font-bold text-teal-700">{eta.formattedWaitTime || 'Calculating...'}</span>
            </div>

            {eta.estimatedCallTime && (
              <div className="flex items-center justify-between text-xs">
                <span className="text-slate-500">Approx. Call Time:</span>
                <span className="font-semibold text-slate-700">{eta.estimatedCallTime}</span>
              </div>
            )}
          </div>
        )}
      </div>

      {/* Print Slip Action (hidden when printing) */}
      {showPrint && (
        <div className="mt-5 pt-3 border-t border-slate-100 flex justify-end print:hidden">
          <button
            onClick={handlePrint}
            className="inline-flex items-center gap-2 px-4 py-2 bg-slate-800 hover:bg-slate-900 text-white rounded-lg text-sm font-medium transition shadow-sm"
          >
            <Printer className="w-4 h-4" /> Print Token Slip
          </button>
        </div>
      )}
    </div>
  );
};

export default TokenCard;
