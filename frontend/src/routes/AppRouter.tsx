import React from 'react';
import { Routes, Route, Navigate } from 'react-router-dom';
import ProtectedRoute from './ProtectedRoute';
import DashboardLayout from '../components/layout/DashboardLayout';
import LoginPage from '../pages/LoginPage';
import RegisterPage from '../pages/RegisterPage';
import AdminDashboard from '../pages/admin/AdminDashboard';
import FacilityDashboard from '../pages/admin/FacilityDashboard';
import SmartParkingPage from '../pages/admin/SmartParkingPage';
import LiveAttendancePage from '../pages/admin/LiveAttendancePage';
import UserManagement from '../pages/admin/UserManagement';
import SystemLogs from '../pages/admin/SystemLogs';
import MedicalDashboard from '../pages/medical/MedicalDashboard';
import PatientsList from '../pages/medical/PatientsList';
import VitalsDashboard from '../pages/medical/VitalsDashboard';
import OutpatientSection from '../pages/medical/OutpatientSection';
import InpatientSection from '../pages/medical/InpatientSection';
import PatientSmartRoomTablet from '../pages/tablet/PatientSmartRoomTablet';
import PharmacyDashboard from '../pages/pharmacy/PharmacyDashboard';
import PharmacyInventory from '../pages/pharmacy/PharmacyInventory';
import PrescriptionsList from '../pages/pharmacy/PrescriptionsList';
import PatientPortal from '../pages/patient/PatientPortal';
import PatientAppointments from '../pages/patient/PatientAppointments';
import PatientPrescriptions from '../pages/patient/PatientPrescriptions';

const AppRouter = () => {
  return (
    <Routes>
      <Route path="/" element={<Navigate to="/login" replace />} />
      <Route path="/login" element={<LoginPage />} />
      <Route path="/register" element={<RegisterPage />} />

      {/* Admin Routes */}
      <Route element={<ProtectedRoute allowedRoles={['Admin']} />}>
        <Route element={<DashboardLayout />}>
          <Route path="/admin" element={<AdminDashboard />} />
          <Route path="/admin/users" element={<UserManagement />} />
          <Route path="/admin/logs" element={<SystemLogs />} />
          <Route path="/admin/facility" element={<FacilityDashboard />} />
          <Route path="/admin/attendance" element={<LiveAttendancePage />} />
          <Route path="/admin/parking" element={<SmartParkingPage />} />
        </Route>
      </Route>

      {/* Medical Routes (Doctors & Nurses) */}
      <Route element={<ProtectedRoute allowedRoles={['Doctor', 'Nurse']} />}>
        <Route element={<DashboardLayout />}>
          <Route path="/medical" element={<MedicalDashboard />} />
          <Route path="/medical/outpatient" element={<OutpatientSection />} />
          <Route path="/medical/patients" element={<PatientsList />} />
          <Route path="/medical/inpatient" element={<InpatientSection />} />
          <Route path="/medical/vitals" element={<VitalsDashboard />} />
        </Route>
      </Route>

      {/* Pharmacy Routes */}
      <Route element={<ProtectedRoute allowedRoles={['Pharmacist']} />}>
        <Route element={<DashboardLayout />}>
          <Route path="/pharmacy" element={<PharmacyDashboard />} />
          <Route path="/pharmacy/inventory" element={<PharmacyInventory />} />
          <Route path="/pharmacy/prescriptions" element={<PrescriptionsList />} />
        </Route>
      </Route>

      {/* Patient Routes (Portal) */}
      <Route element={<ProtectedRoute allowedRoles={['Patient']} />}>
        <Route element={<DashboardLayout />}>
          <Route path="/patient" element={<PatientPortal />} />
          <Route path="/patient/appointments" element={<PatientAppointments />} />
          <Route path="/patient/prescriptions" element={<PatientPrescriptions />} />
        </Route>
        {/* Tablet view for the Patient */}
        <Route path="/tablet" element={<PatientSmartRoomTablet />} />
      </Route>

      {/* Catch all */}
      <Route path="*" element={<Navigate to="/login" replace />} />
    </Routes>
  );
};

export default AppRouter;
