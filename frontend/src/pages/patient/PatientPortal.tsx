import React, { useState, useEffect } from 'react';
import axiosInstance from '../../api/axiosInstance';
import { useAuth } from '../../hooks/useAuth';
import { Calendar, Video, Pill, Clock, TabletSmartphone } from 'lucide-react';
import { Link } from 'react-router-dom';

interface Appointment {
  id: number;
  doctorName: string;
  scheduledTime: string;
  type: string;
  status: string;
  meetingLink: string | null;
}

interface PrescriptionItem {
  id: number;
  medicationName: string;
  form: string;
  instructions: string;
}

interface Prescription {
  id: number;
  doctorName: string;
  status: string;
  createdAt: string;
  items: PrescriptionItem[];
}

const PatientPortal = () => {
  const { user } = useAuth();
  const [appointments, setAppointments] = useState<Appointment[]>([]);
  const [prescriptions, setPrescriptions] = useState<Prescription[]>([]);
  const [loading, setLoading] = useState(true);

  // Fetch the data dynamically from the backend for the logged-in patient
  useEffect(() => {
    const fetchData = async () => {
      try {
        const [apptsRes, presRes] = await Promise.all([
          axiosInstance.get('/Medical/appointments/my'),
          axiosInstance.get('/Medical/prescriptions/my')
        ]);
        
        setAppointments(apptsRes.data);
        setPrescriptions(presRes.data);
      } catch (error) {
        console.error("Failed to fetch portal data:", error);
      } finally {
        setLoading(false);
      }
    };

    fetchData();
  }, [user]);

  if (loading) return <div className="p-8 text-center text-slate-500">Loading your portal...</div>;

  return (
    <div className="space-y-6">
      <div className="flex justify-between items-center">
        <div>
          <h2 className="text-2xl font-bold text-slate-800">Welcome, {user?.fullName}</h2>
          <p className="text-slate-500">Access your medical records, appointments, and prescriptions.</p>
        </div>
        <Link 
          to="/tablet" 
          className="flex items-center px-4 py-2 bg-indigo-600 text-white rounded-lg hover:bg-indigo-700 transition-colors font-medium shadow-sm"
        >
          <TabletSmartphone className="w-5 h-5 mr-2" />
          Open Smart Room Tablet
        </Link>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
        
        {/* Appointments */}
        <div className="card flex flex-col h-[500px]">
          <div className="px-6 py-4 border-b border-slate-200 bg-slate-50 flex items-center justify-between">
            <h3 className="text-lg font-semibold text-slate-800 flex items-center">
              <Calendar className="w-5 h-5 mr-2 text-indigo-600" />
              My Appointments
            </h3>
          </div>
          <div className="flex-1 overflow-y-auto p-4 space-y-4">
            {appointments.length === 0 ? (
              <p className="text-center text-slate-500 py-8">No upcoming appointments.</p>
            ) : (
              appointments.map(appt => (
                <div key={appt.id} className="border border-slate-200 rounded-lg p-4 hover:border-indigo-300 transition-colors">
                  <div className="flex justify-between items-start mb-2">
                    <div>
                      <h4 className="font-medium text-slate-800">Dr. {appt.doctorName}</h4>
                      <p className="text-sm text-slate-500 flex items-center mt-1">
                        <Clock className="w-4 h-4 mr-1"/>
                        {new Date(appt.scheduledTime).toLocaleString([], { dateStyle: 'medium', timeStyle: 'short' })}
                      </p>
                    </div>
                    <span className={`text-xs font-medium px-2.5 py-0.5 rounded-full ${
                      appt.status === 'Scheduled' ? 'bg-indigo-100 text-indigo-800' : 'bg-slate-100 text-slate-800'
                    }`}>
                      {appt.status}
                    </span>
                  </div>
                  
                  {appt.type === 'Online' && appt.meetingLink && appt.status === 'Scheduled' && (
                    <div className="mt-4 pt-3 border-t border-slate-100">
                      <a 
                        href={appt.meetingLink} 
                        target="_blank" 
                        rel="noopener noreferrer"
                        className="w-full inline-flex items-center justify-center px-4 py-2 text-sm font-medium text-white bg-blue-600 rounded-lg hover:bg-blue-700"
                      >
                        <Video className="w-4 h-4 mr-2" />
                        Join Video Consultation
                      </a>
                    </div>
                  )}
                </div>
              ))
            )}
          </div>
        </div>

        {/* Prescriptions */}
        <div className="card flex flex-col h-[500px]">
          <div className="px-6 py-4 border-b border-slate-200 bg-slate-50 flex items-center justify-between">
            <h3 className="text-lg font-semibold text-slate-800 flex items-center">
              <Pill className="w-5 h-5 mr-2 text-indigo-600" />
              My Prescriptions
            </h3>
          </div>
          <div className="flex-1 overflow-y-auto p-4 space-y-4">
            {prescriptions.length === 0 ? (
              <p className="text-center text-slate-500 py-8">No active prescriptions.</p>
            ) : (
              prescriptions.map(pres => (
                <div key={pres.id} className="border border-slate-200 rounded-lg p-4">
                  <div className="flex justify-between items-start mb-2">
                    <span className={`text-xs font-medium px-2.5 py-0.5 rounded-full ${
                      pres.status.startsWith('Completed') ? 'bg-green-100 text-green-800' : 'bg-amber-100 text-amber-800'
                    }`}>
                      {pres.status}
                    </span>
                  </div>
                  
                  <div className="space-y-3 mt-3">
                    {pres.items.map(item => (
                      <div key={item.id}>
                        <h4 className="font-semibold text-slate-800">{item.medicationName} ({item.form})</h4>
                        {item.instructions && (
                          <p className="text-sm text-slate-600 mt-1 bg-slate-50 p-2 rounded">
                            {item.instructions}
                          </p>
                        )}
                      </div>
                    ))}
                  </div>

                  <p className="text-xs text-slate-400 mt-3 border-t border-slate-100 pt-3">
                    Prescribed by Dr. {pres.doctorName} on {new Date(pres.createdAt).toLocaleDateString()}
                  </p>
                </div>
              ))
            )}
          </div>
        </div>

      </div>
    </div>
  );
};

export default PatientPortal;
