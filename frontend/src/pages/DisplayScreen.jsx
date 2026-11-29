import React, { useState, useEffect, useRef } from 'react';
import { doctorService } from '../services/doctor.service';
import { useQueue } from '../hooks/useQueue';
import {
  Tv,
  Volume2,
  VolumeX,
  Maximize2,
  Minimize2,
  Stethoscope,
  Activity,
  ArrowRight,
  Clock,
  Sparkles,
} from 'lucide-react';

const DisplayScreen = () => {
  const [doctors, setDoctors] = useState([]);
  const [selectedDoctorId, setSelectedDoctorId] = useState('');
  const [audioEnabled, setAudioEnabled] = useState(true);
  const [isFullscreen, setIsFullscreen] = useState(false);
  const [flashBuzzer, setFlashBuzzer] = useState(false);
  const audioContextRef = useRef(null);

  // Load doctors
  useEffect(() => {
    const fetchDoctors = async () => {
      try {
        const docs = await doctorService.getAll();
        setDoctors(docs || []);
        if (docs?.length > 0) {
          setSelectedDoctorId(docs[0].id);
        }
      } catch (err) {
        console.error('Failed to load doctors for TV display:', err);
      }
    };
    fetchDoctors();
  }, []);

  const { status, lastCalledToken } = useQueue(selectedDoctorId);

  // Play audio chime when token is called
  const playChime = () => {
    if (!audioEnabled) return;
    try {
      const ctx = audioContextRef.current || new (window.AudioContext || window.webkitAudioContext)();
      audioContextRef.current = ctx;

      const osc = ctx.createOscillator();
      const gain = ctx.createGain();

      osc.type = 'sine';
      // Ding-Dong sound: Two-tone chime
      osc.frequency.setValueAtTime(587.33, ctx.currentTime); // D5
      osc.frequency.setValueAtTime(880, ctx.currentTime + 0.15); // A5

      gain.gain.setValueAtTime(0.3, ctx.currentTime);
      gain.gain.exponentialRampToValueAtTime(0.001, ctx.currentTime + 1.2);

      osc.connect(gain);
      gain.connect(ctx.destination);

      osc.start();
      osc.stop(ctx.currentTime + 1.2);
    } catch (e) {
      console.warn('Audio playback not allowed without user interaction:', e);
    }
  };

  useEffect(() => {
    if (lastCalledToken) {
      setFlashBuzzer(true);
      playChime();
      const timeout = setTimeout(() => setFlashBuzzer(false), 5000);
      return () => clearTimeout(timeout);
    }
  }, [lastCalledToken]);

  const toggleFullscreen = () => {
    if (!document.fullscreenElement) {
      document.documentElement.requestFullscreen().catch(() => {});
      setIsFullscreen(true);
    } else {
      if (document.exitFullscreen) {
        document.exitFullscreen();
        setIsFullscreen(false);
      }
    }
  };

  const currentPatient = status?.currentPatient;
  const nextPatients = status?.nextPatients || [];
  const selectedDoctor = doctors.find((d) => d.id === selectedDoctorId);

  return (
    <div
      className={`min-h-screen bg-slate-950 text-white flex flex-col justify-between p-6 sm:p-10 select-none transition-colors duration-500 ${
        flashBuzzer ? 'ring-8 ring-teal-400 bg-slate-900' : ''
      }`}
    >
      {/* Top TV Bar: Hospital Branding & Controls */}
      <header className="flex items-center justify-between border-b border-slate-800 pb-6">
        <div className="flex items-center gap-4">
          <div className="w-14 h-14 rounded-2xl bg-teal-500 flex items-center justify-center text-slate-950 font-black shadow-lg shadow-teal-500/30">
            <Activity className="w-8 h-8 stroke-[2.5]" />
          </div>
          <div>
            <div className="flex items-center gap-2">
              <h1 className="text-2xl sm:text-3xl font-black tracking-tight text-white">
                MediQueue OPD Board
              </h1>
              <span className="w-2.5 h-2.5 rounded-full bg-teal-400 animate-ping" />
            </div>
            <p className="text-xs sm:text-sm text-teal-400 font-semibold tracking-wide uppercase">
              {status?.doctor?.department || 'Outpatient Department Waiting Lounge'}
            </p>
          </div>
        </div>

        {/* Doctor Selector & Screen Controls */}
        <div className="flex items-center gap-3">
          <select
            value={selectedDoctorId}
            onChange={(e) => setSelectedDoctorId(e.target.value)}
            className="bg-slate-900 border border-slate-700 text-teal-300 font-bold text-sm px-4 py-2.5 rounded-xl focus:outline-none focus:ring-2 focus:ring-teal-500"
          >
            {doctors.map((doc) => (
              <option key={doc.id} value={doc.id}>
                {doc.name} — {doc.specialization}
              </option>
            ))}
          </select>

          <button
            onClick={() => setAudioEnabled(!audioEnabled)}
            className="p-3 bg-slate-900 hover:bg-slate-800 border border-slate-700 rounded-xl text-slate-300 hover:text-white transition"
            title={audioEnabled ? 'Chime Enabled' : 'Chime Muted'}
          >
            {audioEnabled ? <Volume2 className="w-5 h-5 text-teal-400" /> : <VolumeX className="w-5 h-5 text-rose-400" />}
          </button>

          <button
            onClick={toggleFullscreen}
            className="p-3 bg-slate-900 hover:bg-slate-800 border border-slate-700 rounded-xl text-slate-300 hover:text-white transition"
            title="Toggle Fullscreen"
          >
            {isFullscreen ? <Minimize2 className="w-5 h-5" /> : <Maximize2 className="w-5 h-5" />}
          </button>
        </div>
      </header>

      {/* Main Board Center: Big Current Calling Token */}
      <main className="my-auto py-8 grid grid-cols-1 lg:grid-cols-12 gap-8 items-center">
        {/* Left 7 Cols: Currently Active Token Banner */}
        <div className="lg:col-span-7 bg-slate-900/90 border-2 border-teal-500/40 rounded-3xl p-8 sm:p-12 text-center shadow-2xl relative overflow-hidden backdrop-blur-md">
          {flashBuzzer && (
            <div className="absolute top-4 right-4 bg-teal-500 text-slate-950 font-black text-xs uppercase px-3 py-1 rounded-full animate-bounce flex items-center gap-1.5">
              <Sparkles className="w-3.5 h-3.5" /> NOW CALLING
            </div>
          )}

          <div className="inline-flex items-center gap-2 text-teal-400 font-bold uppercase tracking-widest text-sm bg-teal-950/60 border border-teal-500/20 px-4 py-1.5 rounded-full mb-4">
            <Stethoscope className="w-4 h-4" />
            {selectedDoctor?.name || 'Doctor Cabin'}
          </div>

          <p className="text-xs sm:text-sm font-semibold uppercase tracking-wider text-slate-400">
            {currentPatient?.status === 'IN_CONSULTATION'
              ? 'Now In Consultation'
              : currentPatient?.status === 'CALLED'
              ? 'Now Calling To Room'
              : 'Waiting for next patient'}
          </p>

          <div className="my-6">
            <span
              className={`text-8xl sm:text-9xl font-black font-mono tracking-tight transition-all duration-300 ${
                currentPatient
                  ? 'text-teal-400 drop-shadow-[0_0_35px_rgba(20,184,166,0.6)]'
                  : 'text-slate-700'
              }`}
            >
              {currentPatient ? `#${currentPatient.tokenNumber}` : '—'}
            </span>
          </div>

          <div className="pt-4 border-t border-slate-800 flex flex-col sm:flex-row items-center justify-center gap-6 text-sm text-slate-300">
            <div>
              <span className="text-slate-500 text-xs uppercase font-medium">Patient:</span>{' '}
              <span className="font-bold text-white text-base">
                {currentPatient ? currentPatient.patient?.name : 'Ready'}
              </span>
            </div>
            {currentPatient && (
              <div>
                <span className="text-slate-500 text-xs uppercase font-medium">Room:</span>{' '}
                <span className="font-bold text-teal-300 text-base">Cabin 01</span>
              </div>
            )}
          </div>
        </div>

        {/* Right 5 Cols: Next 3-5 Upcoming Tokens in Line */}
        <div className="lg:col-span-5 space-y-4">
          <div className="flex items-center justify-between border-b border-slate-800 pb-2">
            <h3 className="text-sm font-extrabold uppercase tracking-wider text-slate-300 flex items-center gap-2">
              <Clock className="w-4 h-4 text-teal-400" /> Next In Queue
            </h3>
            <span className="text-xs text-teal-400 font-mono font-bold">
              {status?.waitingCount ?? 0} Waiting
            </span>
          </div>

          {nextPatients.length === 0 ? (
            <div className="bg-slate-900/60 border border-slate-800 rounded-2xl p-8 text-center text-slate-500 text-sm">
              Waiting line is currently empty.
            </div>
          ) : (
            <div className="space-y-3">
              {nextPatients.slice(0, 4).map((p, idx) => (
                <div
                  key={p.id}
                  className="bg-slate-900/80 border border-slate-800 hover:border-slate-700 rounded-2xl p-4 flex items-center justify-between transition"
                >
                  <div className="flex items-center gap-4">
                    <div className="w-12 h-12 rounded-xl bg-slate-800 text-teal-300 font-mono font-black text-xl flex items-center justify-center border border-slate-700">
                      #{p.tokenNumber}
                    </div>
                    <div>
                      <h4 className="font-bold text-white text-base">{p.patient?.name}</h4>
                      <p className="text-xs text-slate-400">Position: {idx + 1} in queue</p>
                    </div>
                  </div>
                  <span className="text-xs font-semibold uppercase px-3 py-1 rounded-full bg-slate-800 text-amber-400 border border-amber-400/20">
                    Up Next
                  </span>
                </div>
              ))}
            </div>
          )}
        </div>
      </main>

      {/* Bottom Ticker: Real-time Audio Chime Note */}
      <footer className="border-t border-slate-800 pt-4 flex flex-col sm:flex-row items-center justify-between text-xs text-slate-500">
        <p>
          Audio chime plays when tokens are summoned. Please proceed promptly when your number flashes.
        </p>
        <p className="text-teal-400 font-mono">
          Live Real-Time Sync • MediQueue Engine v1.0
        </p>
      </footer>
    </div>
  );
};

export default DisplayScreen;
