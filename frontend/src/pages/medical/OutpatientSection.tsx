import React, { useState, useEffect } from 'react';
import axiosInstance from '../../api/axiosInstance';
import { Calendar, Clock, Video, PenTool } from 'lucide-react';
import PrescriptionCreateModal from '../../components/medical/PrescriptionCreateModal';

interface Appointment {
  id: number;
  patientId: number;
  patientName: string;
  doctorName: string;
  scheduledTime: string;
  type: string;
  status: string;
  meetingLink: string | null;
}

const OutpatientSection = () => {
  const [appointments, setAppointments] = useState<Appointment[]>([]);
  const [loading, setLoading] = useState(true);
  
  // Prescription Modal State
  const [isModalOpen, setIsModalOpen] = useState(false);
  const [selectedPatientId, setSelectedPatientId] = useState<number | null>(null);
  const [selectedAppointmentId, setSelectedAppointmentId] = useState<number | null>(null);
  const [selectedPatientName, setSelectedPatientName] = useState<string>('');

  useEffect(() => {
    fetchAppointments();
  }, []);

  const fetchAppointments = async () => {
    try {
      const res = await axiosInstance.get('/Medical/appointments');
      setAppointments(res.data);
    } catch (err) {
      console.error("Failed to fetch appointments:", err);
    } finally {
      setLoading(false);
    }
  };

  const openPrescriptionModal = (appointmentId: number, patientId: number, patientName: string) => {
    setSelectedAppointmentId(appointmentId);
    setSelectedPatientId(patientId);
    setSelectedPatientName(patientName);
    setIsModalOpen(true);
  };

  return (
    <div className="p-8 max-w-7xl mx-auto space-y-6">
      <div className="flex justify-between items-center mb-4">
        <div>
          <h1 className="text-2xl font-bold text-slate-800 flex items-center">
            <Calendar className="w-6 h-6 mr-3 text-indigo-600" />
            Outpatient Clinic (My Appointments)
          </h1>
          <p className="text-slate-500 mt-1">Manage your clinic visits, join online meetings, and write prescriptions.</p>
        </div>
      </div>

      <div className="bg-white rounded-xl shadow-sm border border-slate-200 overflow-hidden">
        <table className="w-full text-left text-sm">
          <thead className="bg-slate-50 text-slate-600 font-semibold border-b border-slate-200">
            <tr>
              <th className="px-6 py-4">Time</th>
              <th className="px-6 py-4">Patient Name</th>
              <th className="px-6 py-4">Type</th>
              <th className="px-6 py-4">Status</th>
              <th className="px-6 py-4 text-right">Actions</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-slate-100">
            {loading ? (
              <tr><td colSpan={5} className="p-8 text-center text-slate-500">Loading appointments...</td></tr>
            ) : appointments.length === 0 ? (
              <tr><td colSpan={5} className="p-8 text-center text-slate-500">No appointments found today.</td></tr>
            ) : appointments.map((appt) => (
              <tr key={appt.id} className="hover:bg-slate-50 transition-colors">
                <td className="px-6 py-4 font-medium text-slate-700 flex items-center">
                  <Clock className="w-4 h-4 mr-2 text-slate-400" />
                  {new Date(appt.scheduledTime).toLocaleString([], { dateStyle: 'medium', timeStyle: 'short' })}
                </td>
                <td className="px-6 py-4">
                  <div className="flex items-center">
                    <div className="w-8 h-8 rounded-full bg-indigo-100 flex items-center justify-center text-indigo-700 font-bold mr-3">
                      {appt.patientName.charAt(0)}
                    </div>
                    <span className="font-medium text-slate-800">{appt.patientName}</span>
                  </div>
                </td>
                <td className="px-6 py-4 text-slate-600">
                  {appt.type}
                  <div className="text-xs text-slate-400 mt-0.5">{appt.type === 'Online' ? 'Telehealth' : 'Clinic Visit'}</div>
                </td>
                <td className="px-6 py-4">
                  <span className={`inline-flex px-2 py-1 rounded text-xs font-medium ${
                    appt.status === 'Scheduled' ? 'bg-blue-50 text-blue-700' :
                    appt.status === 'Completed' ? 'bg-emerald-50 text-emerald-700' :
                    'bg-rose-50 text-rose-700'
                  }`}>
                    {appt.status}
                  </span>
                </td>
                <td className="px-6 py-4 text-right space-x-3">
                  {appt.type === 'Online' && appt.status === 'Scheduled' && appt.meetingLink && (
                    <a href={appt.meetingLink} target="_blank" rel="noopener noreferrer" className="inline-flex items-center text-indigo-600 hover:text-indigo-900 font-medium">
                      <Video className="w-4 h-4 mr-1" /> Join Call
                    </a>
                  )}
                  <button 
                    onClick={() => openPrescriptionModal(appt.id, appt.patientId, appt.patientName)}
                    className="inline-flex items-center text-emerald-600 hover:text-emerald-900 font-medium"
                  >
                    <PenTool className="w-4 h-4 mr-1" /> Write Rx
                  </button>
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>

      <PrescriptionCreateModal 
        isOpen={isModalOpen}
        onClose={() => setIsModalOpen(false)}
        appointmentId={selectedAppointmentId}
        patientId={selectedPatientId}
        patientName={selectedPatientName}
        onSuccess={() => alert('Prescription sent to pharmacy successfully!')}
      />
    </div>
  );
};

export default OutpatientSection;
