import React, { useState, useEffect } from 'react';
import axiosInstance from '../../api/axiosInstance';
import { Calendar, Video, Clock } from 'lucide-react';

interface Appointment {
  id: number;
  doctorName: string;
  scheduledTime: string;
  type: string;
  status: string;
  meetingLink: string | null;
}

const PatientAppointments = () => {
  const [appointments, setAppointments] = useState<Appointment[]>([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    const fetchAppointments = async () => {
      try {
        const response = await axiosInstance.get('/Medical/appointments/my');
        setAppointments(response.data);
      } catch (error) {
        console.error("Failed to fetch appointments:", error);
      } finally {
        setLoading(false);
      }
    };
    fetchAppointments();
  }, []);

  return (
    <div className="p-8 max-w-7xl mx-auto">
      <div className="flex justify-between items-center mb-8">
        <div>
          <h1 className="text-2xl font-bold text-slate-800 flex items-center">
            <Calendar className="w-6 h-6 mr-3 text-indigo-600" />
            My Appointments
          </h1>
          <p className="text-slate-500 mt-1">Manage your upcoming and past consultations</p>
        </div>
        <button className="bg-indigo-600 hover:bg-indigo-700 text-white px-4 py-2 rounded-lg text-sm font-medium transition-colors shadow-sm">
          Book Appointment
        </button>
      </div>

      <div className="bg-white rounded-xl shadow-sm border border-slate-200 overflow-hidden">
        <table className="w-full text-left text-sm">
          <thead className="bg-slate-50 text-slate-600 font-semibold border-b border-slate-200">
            <tr>
              <th className="px-6 py-4">Date & Time</th>
              <th className="px-6 py-4">Doctor</th>
              <th className="px-6 py-4">Type</th>
              <th className="px-6 py-4">Status</th>
              <th className="px-6 py-4 text-right">Action</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-slate-100">
            {loading ? (
              <tr><td colSpan={5} className="p-8 text-center text-slate-500">Loading your schedule...</td></tr>
            ) : appointments.length === 0 ? (
              <tr><td colSpan={5} className="p-8 text-center text-slate-500">You have no appointments booked.</td></tr>
            ) : (
              appointments.map(appt => (
                <tr key={appt.id} className="hover:bg-slate-50 transition-colors">
                  <td className="px-6 py-4">
                    <div className="flex items-center font-medium text-slate-800">
                      <Clock className="w-4 h-4 mr-2 text-slate-400" />
                      {new Date(appt.scheduledTime).toLocaleString([], { dateStyle: 'medium', timeStyle: 'short' })}
                    </div>
                  </td>
                  <td className="px-6 py-4 font-semibold text-slate-800">Dr. {appt.doctorName}</td>
                  <td className="px-6 py-4 text-slate-600">{appt.type}</td>
                  <td className="px-6 py-4">
                    <span className={`inline-flex px-2.5 py-1 rounded-full text-xs font-medium ${
                      appt.status === 'Scheduled' ? 'bg-indigo-50 text-indigo-700' : 'bg-slate-100 text-slate-700'
                    }`}>
                      {appt.status}
                    </span>
                  </td>
                  <td className="px-6 py-4 text-right">
                    {appt.type === 'Online' && appt.status === 'Scheduled' && appt.meetingLink ? (
                      <a href={appt.meetingLink} target="_blank" rel="noopener noreferrer" className="inline-flex items-center justify-center px-3 py-1.5 text-xs font-medium text-white bg-blue-600 rounded-lg hover:bg-blue-700 transition-colors">
                        <Video className="w-4 h-4 mr-1" /> Join Call
                      </a>
                    ) : (
                      <span className="text-slate-400 text-xs">No Action</span>
                    )}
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

export default PatientAppointments;
