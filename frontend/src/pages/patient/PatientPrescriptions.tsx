import React, { useState, useEffect } from 'react';
import axiosInstance from '../../api/axiosInstance';
import { Pill, CheckCircle } from 'lucide-react';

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

const PatientPrescriptions = () => {
  const [prescriptions, setPrescriptions] = useState<Prescription[]>([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    const fetchPrescriptions = async () => {
      try {
        const response = await axiosInstance.get('/Medical/prescriptions/my');
        setPrescriptions(response.data);
      } catch (error) {
        console.error("Failed to fetch prescriptions:", error);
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
            <Pill className="w-6 h-6 mr-3 text-indigo-600" />
            My Prescriptions
          </h1>
          <p className="text-slate-500 mt-1">View your active and historical medication plans</p>
        </div>
      </div>

      <div className="bg-white rounded-xl shadow-sm border border-slate-200 overflow-hidden">
        <table className="w-full text-left text-sm">
          <thead className="bg-slate-50 text-slate-600 font-semibold border-b border-slate-200">
            <tr>
              <th className="px-6 py-4">Medication</th>
              <th className="px-6 py-4">Instructions</th>
              <th className="px-6 py-4">Prescribed By</th>
              <th className="px-6 py-4">Date</th>
              <th className="px-6 py-4 text-right">Status</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-slate-100">
            {loading ? (
              <tr><td colSpan={5} className="p-8 text-center text-slate-500">Loading your prescriptions...</td></tr>
            ) : prescriptions.length === 0 ? (
              <tr><td colSpan={5} className="p-8 text-center text-slate-500">You have no active prescriptions.</td></tr>
            ) : (
              prescriptions.map(pres => (
                <React.Fragment key={pres.id}>
                  {pres.items.map((item, idx) => (
                    <tr key={`${pres.id}-${item.id}`} className="hover:bg-slate-50 transition-colors">
                      <td className="px-6 py-4 font-bold text-slate-800">{item.medicationName} ({item.form})</td>
                      <td className="px-6 py-4 text-slate-600">{item.instructions || 'N/A'}</td>
                      {idx === 0 && (
                        <>
                          <td className="px-6 py-4 font-medium text-slate-700" rowSpan={pres.items.length}>Dr. {pres.doctorName}</td>
                          <td className="px-6 py-4 text-slate-500" rowSpan={pres.items.length}>
                            {new Date(pres.createdAt).toLocaleDateString()}
                          </td>
                          <td className="px-6 py-4 text-right" rowSpan={pres.items.length}>
                            <span className={`inline-flex items-center justify-end px-2.5 py-1 rounded-full text-xs font-medium ${
                              pres.status.startsWith('Completed') ? 'bg-emerald-50 text-emerald-700 border border-emerald-200' : 'bg-amber-50 text-amber-700 border border-amber-200'
                            }`}>
                              {pres.status.startsWith('Completed') && <CheckCircle className="w-3 h-3 mr-1" />}
                              {pres.status}
                            </span>
                          </td>
                        </>
                      )}
                    </tr>
                  ))}
                </React.Fragment>
              ))
            )}
          </tbody>
        </table>
      </div>
    </div>
  );
};

export default PatientPrescriptions;
