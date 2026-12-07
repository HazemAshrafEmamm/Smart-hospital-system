import React, { useState, useEffect } from 'react';
import axiosInstance from '../../api/axiosInstance';
import { Users, Search, Activity, FileText } from 'lucide-react';

interface Patient {
  id: number;
  fullName: string;
  nationalId: string;
  dateOfBirth: string;
  bloodType: string;
  roomNumber: string | null;
}

const PatientsList = () => {
  const [patients, setPatients] = useState<Patient[]>([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    const fetchPatients = async () => {
      try {
        const res = await axiosInstance.get('/Medical/patients');
        setPatients(res.data);
      } catch (err) {
        console.error("Failed to fetch patients:", err);
      } finally {
        setLoading(false);
      }
    };
    fetchPatients();
  }, []);
  return (
    <div className="p-8 max-w-7xl mx-auto">
      <div className="flex justify-between items-center mb-8">
        <div>
          <h1 className="text-2xl font-bold text-slate-800 flex items-center">
            <Users className="w-6 h-6 mr-3 text-indigo-600" />
            Patient Directory
          </h1>
          <p className="text-slate-500 mt-1">View and manage all registered patients</p>
        </div>
        <div className="relative">
          <Search className="w-5 h-5 absolute left-3 top-2.5 text-slate-400" />
          <input 
            type="text" 
            placeholder="Search patients..." 
            className="pl-10 pr-4 py-2 border border-slate-200 rounded-lg text-sm focus:outline-none focus:ring-2 focus:ring-indigo-500 w-64 shadow-sm"
          />
        </div>
      </div>

      <div className="bg-white rounded-xl shadow-sm border border-slate-200 overflow-hidden">
        <table className="w-full text-left text-sm">
          <thead className="bg-slate-50 text-slate-600 font-semibold border-b border-slate-200">
            <tr>
              <th className="px-6 py-4">Patient Name</th>
              <th className="px-6 py-4">National ID</th>
              <th className="px-6 py-4">Details</th>
              <th className="px-6 py-4">Location</th>
              <th className="px-6 py-4 text-right">Records</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-slate-100">
            {loading ? (
              <tr><td colSpan={5} className="p-8 text-center text-slate-500">Loading patients...</td></tr>
            ) : patients.length === 0 ? (
              <tr><td colSpan={5} className="p-8 text-center text-slate-500">No patients found.</td></tr>
            ) : patients.map((p) => {
              const age = p.dateOfBirth ? new Date().getFullYear() - new Date(p.dateOfBirth).getFullYear() : 'N/A';
              const location = p.roomNumber ? `Room ${p.roomNumber}` : 'Outpatient';
              
              return (
                <tr key={p.id} className="hover:bg-slate-50 transition-colors">
                  <td className="px-6 py-4">
                    <div className="flex items-center">
                      <div className="w-10 h-10 rounded-lg bg-indigo-50 border border-indigo-100 flex items-center justify-center text-indigo-700 font-bold mr-3">
                        {p.fullName?.charAt(0) || 'P'}
                      </div>
                      <span className="font-semibold text-slate-800">{p.fullName}</span>
                    </div>
                  </td>
                  <td className="px-6 py-4 text-slate-600 font-mono text-xs">{p.nationalId || 'N/A'}</td>
                  <td className="px-6 py-4 text-slate-600">
                    {age} Yrs • <span className="text-rose-600 font-bold">{p.bloodType}</span>
                  </td>
                  <td className="px-6 py-4">
                    <span className={`inline-flex px-2 py-1 rounded text-xs font-medium ${
                      !p.roomNumber ? 'bg-slate-100 text-slate-600' : 'bg-teal-50 text-teal-700'
                    }`}>
                      {location}
                    </span>
                  </td>
                  <td className="px-6 py-4 text-right">
                    <button className="text-indigo-600 hover:text-indigo-800 px-3 py-1.5 rounded-lg hover:bg-indigo-50 transition-colors text-xs font-medium inline-flex items-center">
                      <FileText className="w-4 h-4 mr-1.5" /> EMR
                    </button>
                    <button className="text-rose-600 hover:text-rose-800 px-3 py-1.5 rounded-lg hover:bg-rose-50 transition-colors text-xs font-medium inline-flex items-center ml-2">
                      <Activity className="w-4 h-4 mr-1.5" /> Vitals
                    </button>
                  </td>
                </tr>
              );
            })}
          </tbody>
        </table>
      </div>
    </div>
  );
};

export default PatientsList;
