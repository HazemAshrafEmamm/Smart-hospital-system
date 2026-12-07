import React, { useState, useEffect } from 'react';
import axiosInstance from '../../api/axiosInstance';
import { Pill, Search, FileText, CheckCircle } from 'lucide-react';

interface PrescriptionItem {
  id: number;
  medicationName: string;
  form: string;
}

interface Prescription {
  id: number;
  patientName: string;
  doctorName: string;
  status: string;
  createdAt: string;
  items: PrescriptionItem[];
}

const PrescriptionsList = () => {
  const [prescriptions, setPrescriptions] = useState<Prescription[]>([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    const fetchPrescriptions = async () => {
      try {
        const res = await axiosInstance.get('/Medical/prescriptions/all');
        setPrescriptions(res.data);
      } catch (err) {
        console.error("Failed to fetch prescriptions:", err);
      } finally {
        setLoading(false);
      }
    };
    fetchPrescriptions();
  }, []);
  return (
    <div className="p-8 max-w-7xl mx-auto">
      <div className="flex justify-between items-center mb-8">
        <div>
          <h1 className="text-2xl font-bold text-slate-800 flex items-center">
            <FileText className="w-6 h-6 mr-3 text-indigo-600" />
            Prescriptions Archive
          </h1>
          <p className="text-slate-500 mt-1">View history of all dispensed medications</p>
        </div>
        <div className="relative">
          <Search className="w-5 h-5 absolute left-3 top-2.5 text-slate-400" />
          <input 
            type="text" 
            placeholder="Search prescriptions..." 
            className="pl-10 pr-4 py-2 border border-slate-200 rounded-lg text-sm focus:outline-none focus:ring-2 focus:ring-indigo-500 w-64 shadow-sm"
          />
        </div>
      </div>

      <div className="bg-white rounded-xl shadow-sm border border-slate-200 overflow-hidden">
        <table className="w-full text-left text-sm">
          <thead className="bg-slate-50 text-slate-600 font-semibold border-b border-slate-200">
            <tr>
              <th className="px-6 py-4">Date</th>
              <th className="px-6 py-4">Patient Name</th>
              <th className="px-6 py-4">Medication & Dosage</th>
              <th className="px-6 py-4">Prescribed By</th>
              <th className="px-6 py-4">Status</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-slate-100">
            {loading ? (
              <tr><td colSpan={5} className="p-8 text-center text-slate-500">Loading archive...</td></tr>
            ) : prescriptions.length === 0 ? (
              <tr><td colSpan={5} className="p-8 text-center text-slate-500">No prescriptions found in the archive.</td></tr>
            ) : prescriptions.map((pres) => (
              <tr key={pres.id} className="hover:bg-slate-50 transition-colors">
                <td className="px-6 py-4 text-slate-500 font-medium">
                  {new Date(pres.createdAt).toLocaleDateString()}
                </td>
                <td className="px-6 py-4 font-bold text-slate-700">{pres.patientName}</td>
                <td className="px-6 py-4">
                  <div className="flex flex-col space-y-2">
                    {pres.items && pres.items.map(item => (
                      <div key={item.id} className="flex items-center">
                        <div className="w-6 h-6 rounded-full bg-indigo-50 flex items-center justify-center mr-2">
                          <Pill className="w-3 h-3 text-indigo-600" />
                        </div>
                        <div>
                          <p className="font-semibold text-sm text-slate-800">{item.medicationName} <span className="text-slate-500 font-normal">({item.form})</span></p>
                        </div>
                      </div>
                    ))}
                  </div>
                </td>
                <td className="px-6 py-4 text-slate-600">Dr. {pres.doctorName}</td>
                <td className="px-6 py-4">
                  <span className={`inline-flex items-center px-2.5 py-1 rounded-full text-xs font-medium border ${
                    pres.status.startsWith('Completed') ? 'bg-emerald-50 text-emerald-700 border-emerald-200' :
                    'bg-amber-50 text-amber-700 border-amber-200'
                  }`}>
                    {pres.status.startsWith('Completed') && <CheckCircle className="w-3 h-3 mr-1" />}
                    {pres.status}
                  </span>
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </div>
  );
};

export default PrescriptionsList;
