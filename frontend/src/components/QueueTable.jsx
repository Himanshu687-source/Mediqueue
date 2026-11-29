import React, { useState } from 'react';
import {
  PhoneCall,
  Play,
  CheckCircle,
  SkipForward,
  RotateCcw,
  XCircle,
  Printer,
  Search,
} from 'lucide-react';
import StatusBadge from './StatusBadge';

const QueueTable = ({
  appointments = [],
  isDoctor = false,
  isReception = false,
  onCall,
  onStart,
  onComplete,
  onSkip,
  onRecall,
  onCancel,
  onSelectToken,
}) => {
  const [filterStatus, setFilterStatus] = useState('ALL');
  const [searchTerm, setSearchTerm] = useState('');

  const filteredAppointments = appointments.filter((appt) => {
    const matchesStatus = filterStatus === 'ALL' || appt.status === filterStatus;
    const matchesSearch =
      searchTerm === '' ||
      appt.tokenNumber.toString().includes(searchTerm) ||
      appt.patient?.name?.toLowerCase().includes(searchTerm.toLowerCase()) ||
      appt.patient?.phone?.includes(searchTerm);
    return matchesStatus && matchesSearch;
  });

  const statusTabs = [
    { key: 'ALL', label: 'All' },
    { key: 'WAITING', label: 'Waiting' },
    { key: 'CALLED', label: 'Called' },
    { key: 'IN_CONSULTATION', label: 'In Consultation' },
    { key: 'COMPLETED', label: 'Completed' },
    { key: 'SKIPPED', label: 'Skipped' },
    { key: 'CANCELLED', label: 'Cancelled' },
  ];

  return (
    <div className="bg-white rounded-xl border border-slate-200 shadow-sm overflow-hidden">
      {/* Header Controls: Filters & Search */}
      <div className="p-4 border-b border-slate-100 flex flex-col md:flex-row md:items-center justify-between gap-3">
        {/* Status Filter Tabs */}
        <div className="flex flex-wrap items-center gap-1.5">
          {statusTabs.map((tab) => (
            <button
              key={tab.key}
              onClick={() => setFilterStatus(tab.key)}
              className={`px-3 py-1.5 rounded-lg text-xs font-semibold transition ${
                filterStatus === tab.key
                  ? 'bg-teal-600 text-white shadow-sm'
                  : 'bg-slate-100 hover:bg-slate-200 text-slate-600'
              }`}
            >
              {tab.label}
            </button>
          ))}
        </div>

        {/* Search */}
        <div className="relative w-full md:w-64">
          <Search className="w-4 h-4 absolute left-3 top-2.5 text-slate-400" />
          <input
            type="text"
            placeholder="Search token, name, phone..."
            value={searchTerm}
            onChange={(e) => setSearchTerm(e.target.value)}
            className="w-full pl-9 pr-3 py-1.5 bg-slate-50 border border-slate-200 rounded-lg text-xs focus:outline-none focus:ring-2 focus:ring-teal-500 transition"
          />
        </div>
      </div>

      {/* Table */}
      <div className="overflow-x-auto">
        <table className="w-full text-left text-sm">
          <thead className="bg-slate-50 text-slate-500 text-xs uppercase font-semibold border-b border-slate-100">
            <tr>
              <th className="py-3 px-4">Token #</th>
              <th className="py-3 px-4">Patient Name</th>
              <th className="py-3 px-4">Details</th>
              <th className="py-3 px-4">Channel</th>
              <th className="py-3 px-4">Status</th>
              <th className="py-3 px-4 text-right">Actions</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-slate-100">
            {filteredAppointments.length === 0 ? (
              <tr>
                <td colSpan={6} className="py-8 text-center text-slate-400 text-sm">
                  No appointments found for the selected filter.
                </td>
              </tr>
            ) : (
              filteredAppointments.map((appt) => (
                <tr
                  key={appt.id}
                  className={`hover:bg-slate-50/80 transition ${
                    appt.status === 'IN_CONSULTATION'
                      ? 'bg-blue-50/40'
                      : appt.status === 'CALLED'
                      ? 'bg-teal-50/40'
                      : ''
                  }`}
                >
                  {/* Token Number */}
                  <td className="py-3 px-4 font-mono font-bold text-slate-900">
                    <span className="inline-flex items-center justify-center w-8 h-8 rounded-lg bg-slate-100 text-teal-800 font-extrabold text-sm border border-slate-200">
                      #{appt.tokenNumber}
                    </span>
                  </td>

                  {/* Patient Name */}
                  <td className="py-3 px-4 font-semibold text-slate-800">
                    {appt.patient?.name || 'Walk-In Patient'}
                    <span className="block text-xs font-normal text-slate-400">
                      {appt.patient?.phone}
                    </span>
                  </td>

                  {/* Details */}
                  <td className="py-3 px-4 text-xs text-slate-600">
                    {appt.patient?.age ? `${appt.patient.age} yrs` : '—'} /{' '}
                    {appt.patient?.gender || '—'}
                  </td>

                  {/* Source */}
                  <td className="py-3 px-4">
                    <span
                      className={`text-[11px] font-semibold uppercase px-2 py-0.5 rounded ${
                        appt.source === 'ONLINE'
                          ? 'bg-indigo-50 text-indigo-700 border border-indigo-200'
                          : 'bg-emerald-50 text-emerald-700 border border-emerald-200'
                      }`}
                    >
                      {appt.source}
                    </span>
                  </td>

                  {/* Status */}
                  <td className="py-3 px-4">
                    <StatusBadge status={appt.status} size="sm" />
                  </td>

                  {/* Actions */}
                  <td className="py-3 px-4 text-right">
                    <div className="flex items-center justify-end gap-1.5">
                      {/* Doctor Controls */}
                      {isDoctor && (
                        <>
                          {appt.status === 'WAITING' && (
                            <button
                              onClick={() => onCall && onCall(appt.id)}
                              title="Call Patient"
                              className="px-2.5 py-1 bg-teal-600 hover:bg-teal-700 text-white rounded text-xs font-medium flex items-center gap-1 shadow-sm transition"
                            >
                              <PhoneCall className="w-3.5 h-3.5" /> Call
                            </button>
                          )}

                          {appt.status === 'CALLED' && (
                            <button
                              onClick={() => onStart && onStart(appt.id)}
                              title="Start Consultation"
                              className="px-2.5 py-1 bg-blue-600 hover:bg-blue-700 text-white rounded text-xs font-medium flex items-center gap-1 shadow-sm transition"
                            >
                              <Play className="w-3.5 h-3.5" /> Start
                            </button>
                          )}

                          {appt.status === 'IN_CONSULTATION' && (
                            <button
                              onClick={() => onComplete && onComplete(appt.id)}
                              title="Complete Consultation"
                              className="px-2.5 py-1 bg-emerald-600 hover:bg-emerald-700 text-white rounded text-xs font-medium flex items-center gap-1 shadow-sm transition"
                            >
                              <CheckCircle className="w-3.5 h-3.5" /> Complete
                            </button>
                          )}

                          {(appt.status === 'WAITING' || appt.status === 'CALLED') && (
                            <button
                              onClick={() => onSkip && onSkip(appt.id)}
                              title="Skip Patient"
                              className="px-2 py-1 bg-slate-100 hover:bg-slate-200 text-slate-700 rounded text-xs font-medium transition"
                            >
                              <SkipForward className="w-3.5 h-3.5" />
                            </button>
                          )}

                          {appt.status === 'SKIPPED' && (
                            <button
                              onClick={() => onRecall && onRecall(appt.id)}
                              title="Recall to Waiting Queue"
                              className="px-2.5 py-1 bg-amber-500 hover:bg-amber-600 text-white rounded text-xs font-medium flex items-center gap-1 shadow-sm transition"
                            >
                              <RotateCcw className="w-3.5 h-3.5" /> Recall
                            </button>
                          )}
                        </>
                      )}

                      {/* Receptionist or General Controls */}
                      {onSelectToken && (
                        <button
                          onClick={() => onSelectToken(appt)}
                          title="Print / View Slip"
                          className="px-2 py-1 bg-slate-100 hover:bg-slate-200 text-slate-700 rounded text-xs font-medium transition"
                        >
                          <Printer className="w-3.5 h-3.5" />
                        </button>
                      )}

                      {(isReception || isDoctor) &&
                        appt.status !== 'COMPLETED' &&
                        appt.status !== 'CANCELLED' && (
                          <button
                            onClick={() => {
                              if (confirm(`Are you sure you want to cancel token #${appt.tokenNumber}?`)) {
                                onCancel && onCancel(appt.id, 'Cancelled by operator');
                              }
                            }}
                            title="Cancel Appointment"
                            className="px-2 py-1 bg-rose-50 hover:bg-rose-100 text-rose-600 rounded text-xs font-medium transition"
                          >
                            <XCircle className="w-3.5 h-3.5" />
                          </button>
                        )}
                    </div>
                  </td>
                </tr>
              ))
            )}
          </tbody>
        </table>
      </div>
    </div>
  );
};

export default QueueTable;
