import React from 'react';
import { BrowserRouter, Routes, Route, Navigate } from 'react-router-dom';
import { AuthProvider } from './contexts/AuthContext';
import ProtectedRoute from './components/ProtectedRoute';

import Login from './pages/Login';
import PatientBooking from './pages/PatientBooking';
import DisplayScreen from './pages/DisplayScreen';
import ReceptionDashboard from './pages/ReceptionDashboard';
import DoctorDashboard from './pages/DoctorDashboard';
import AdminPanel from './pages/AdminPanel';

function App() {
  return (
    <BrowserRouter>
      <AuthProvider>
        <Routes>
          {/* Public Patient Booking & Live Tracking */}
          <Route path="/" element={<PatientBooking />} />
          <Route path="/book" element={<PatientBooking />} />

          {/* Hospital Waiting Area TV Display Board */}
          <Route path="/display" element={<DisplayScreen />} />
          <Route path="/display/:doctorId" element={<DisplayScreen />} />

          {/* Staff Login */}
          <Route path="/login" element={<Login />} />

          {/* Receptionist Portal (Receptionist + Admin) */}
          <Route
            path="/reception"
            element={
              <ProtectedRoute allowedRoles={['RECEPTIONIST', 'ADMIN']}>
                <ReceptionDashboard />
              </ProtectedRoute>
            }
          />

          {/* Doctor Outpatient Desk (Doctor + Admin) */}
          <Route
            path="/doctor"
            element={
              <ProtectedRoute allowedRoles={['DOCTOR', 'ADMIN']}>
                <DoctorDashboard />
              </ProtectedRoute>
            }
          />

          {/* Super Admin Panel (Admin only) */}
          <Route
            path="/admin"
            element={
              <ProtectedRoute allowedRoles={['ADMIN']}>
                <AdminPanel />
              </ProtectedRoute>
            }
          />

          {/* Catch-all redirect */}
          <Route path="*" element={<Navigate to="/" replace />} />
        </Routes>
      </AuthProvider>
    </BrowserRouter>
  );
}

export default App;
