import React from 'react';
import { NavLink, useLocation } from 'react-router-dom';
import { useAuth } from '../../hooks/useAuth';
import { 
  Users, Activity, Pill, Settings, LogOut, FileText, Calendar, 
  MonitorSmartphone, ShieldAlert, DoorClosed, Fingerprint, Car
} from 'lucide-react';

const Sidebar = () => {
  const { user, logout } = useAuth();
  const location = useLocation();

  if (!user) return null;

  const getLinks = () => {
    switch (user.role) {
      case 'Admin':
        return [
          { name: 'Dashboard', path: '/admin', icon: <Activity className="w-5 h-5" /> },
          { name: 'Facility & Security', path: '/admin/facility', icon: <ShieldAlert className="w-5 h-5" /> },
          { name: 'Live Attendance', path: '/admin/attendance', icon: <Fingerprint className="w-5 h-5" /> },
          { name: 'Smart Parking', path: '/admin/parking', icon: <Car className="w-5 h-5" /> },
          { name: 'User Management', path: '/admin/users', icon: <Users className="w-5 h-5" /> },
          { name: 'System Logs', path: '/admin/logs', icon: <FileText className="w-5 h-5" /> },
        ];
      case 'Doctor':
      case 'Nurse':
        return [
          { name: 'Medical Dashboard', path: '/medical', icon: <Activity className="w-5 h-5" /> },
          { name: 'Outpatient Clinic', path: '/medical/outpatient', icon: <Calendar className="w-5 h-5" /> },
          { name: 'Inpatient Wards', path: '/medical/inpatient', icon: <DoorClosed className="w-5 h-5" /> },
          { name: 'Live Vitals', path: '/medical/vitals', icon: <MonitorSmartphone className="w-5 h-5" /> },
          { name: 'Patients List', path: '/medical/patients', icon: <Users className="w-5 h-5" /> },
        ];
      case 'Pharmacist':
        return [
          { name: 'Pharmacy Dashboard', path: '/pharmacy', icon: <Pill className="w-5 h-5" /> },
          { name: 'Medication Inventory', path: '/pharmacy/inventory', icon: <Activity className="w-5 h-5" /> },
          { name: 'Prescriptions', path: '/pharmacy/prescriptions', icon: <FileText className="w-5 h-5" /> },
        ];
      case 'Patient':
        return [
          { name: 'My Portal', path: '/patient', icon: <Activity className="w-5 h-5" /> },
          { name: 'My Appointments', path: '/patient/appointments', icon: <Calendar className="w-5 h-5" /> },
          { name: 'My Prescriptions', path: '/patient/prescriptions', icon: <Pill className="w-5 h-5" /> },
        ];
      default:
        return [];
    }
  };

  const links = getLinks();

  return (
    <aside className="w-64 bg-navy text-white h-screen flex flex-col fixed left-0 top-0 z-20">
      <div className="h-16 flex items-center px-6 border-b border-navy-light">
        <Activity className="h-8 w-8 text-indigo-400 mr-3" />
        <span className="text-xl font-bold tracking-tight">Smart Hospital</span>
      </div>

      <div className="flex-1 overflow-y-auto py-4">
        <nav className="space-y-1 px-3">
          {links.map((link) => {
            const isActive = location.pathname === link.path || 
                             (link.path !== '/' && link.path.split('/').length > 2 && location.pathname.startsWith(link.path));
            
            return (
              <NavLink
                key={link.name}
                to={link.path}
                className={`flex items-center px-3 py-2.5 rounded-lg transition-colors duration-200 ${
                  isActive 
                    ? 'bg-indigo-600 text-white' 
                    : 'text-slate-300 hover:bg-navy-light hover:text-white'
                }`}
              >
                {link.icon}
                <span className="ml-3 font-medium text-sm">{link.name}</span>
              </NavLink>
            )
          })}
        </nav>
      </div>

      <div className="p-4 border-t border-navy-light">
        <button
          onClick={logout}
          className="flex items-center w-full px-3 py-2.5 text-sm font-medium text-slate-300 rounded-lg hover:bg-navy-light hover:text-white transition-colors duration-200"
        >
          <LogOut className="w-5 h-5 mr-3" />
          Sign Out
        </button>
      </div>
    </aside>
  );
};

export default Sidebar;
