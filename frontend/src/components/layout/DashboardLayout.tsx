import React from 'react';
import { Outlet } from 'react-router-dom';
import Sidebar from './Sidebar';
import TopNavbar from './TopNavbar';
import EmergencyOverlay from './EmergencyOverlay';
import NurseCallToast from './NurseCallToast';
import { useSignalR } from '../../hooks/useSignalR';

const DashboardLayout = () => {
  const { fireAlertActive, nurseCalls, dismissNurseCall } = useSignalR();

  return (
    <div className="flex h-screen bg-gray-50 overflow-hidden">
      <Sidebar />
      <div className="flex-1 ml-64 flex flex-col h-screen overflow-hidden">
        <TopNavbar />
        <main className="flex-1 overflow-x-hidden overflow-y-auto bg-gray-50 p-6">
          <Outlet />
        </main>
      </div>
      
      {/* Global Overlays triggered via SignalR */}
      <EmergencyOverlay active={fireAlertActive} />
      <NurseCallToast calls={nurseCalls} onDismiss={dismissNurseCall} />
    </div>
  );
};

export default DashboardLayout;
