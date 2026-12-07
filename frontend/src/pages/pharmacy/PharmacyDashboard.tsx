import React, { useState, useEffect } from 'react';
import axiosInstance from '../../api/axiosInstance';
import { Pill, CheckCircle, Clock, Check, X } from 'lucide-react';

interface PrescriptionItem {
  id: number;
  medicationId: number;
  medicationName: string;
  form: string;
  instructions: string;
  isDispensed: boolean;
}

interface Prescription {
  id: number;
  patientName: string;
  doctorName: string;
  status: string;
  createdAt: string;
  items: PrescriptionItem[];
}

const PharmacyDashboard = () => {
  const [prescriptions, setPrescriptions] = useState<Prescription[]>([]);
  const [loading, setLoading] = useState(true);
  
  // Track which items have been checked to be dispensed for a given prescription
  const [checkedItems, setCheckedItems] = useState<{ [prescriptionId: number]: number[] }>({});

  const fetchPrescriptions = async () => {
    try {
      setLoading(true);
      const response = await axiosInstance.get('/Medical/prescriptions/pending');
      setPrescriptions(response.data);
      
      // Initialize checked state
      const initialChecked: { [key: number]: number[] } = {};
      response.data.forEach((p: Prescription) => {
        initialChecked[p.id] = p.items.filter(i => i.isDispensed).map(i => i.id);
      });
      setCheckedItems(initialChecked);
    } catch (error) {
      console.error("Failed to load prescriptions", error);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchPrescriptions();
  }, []);

  const toggleItem = (prescriptionId: number, itemId: number) => {
    setCheckedItems(prev => {
      const current = prev[prescriptionId] || [];
      if (current.includes(itemId)) {
        return { ...prev, [prescriptionId]: current.filter(id => id !== itemId) };
      } else {
        return { ...prev, [prescriptionId]: [...current, itemId] };
      }
    });
  };

  const handleCompleteDispense = async (prescriptionId: number) => {
    const itemsToDispense = checkedItems[prescriptionId] || [];
    if (itemsToDispense.length === 0) {
      if (!window.confirm("No medications selected. Mark as complete (missing all items)?")) return;
    }

    try {
      await axiosInstance.post(`/Medical/prescriptions/${prescriptionId}/dispense`, itemsToDispense);
      // Refetch
      fetchPrescriptions();
    } catch (error) {
      console.error("Failed to dispense prescription", error);
      alert("Error dispensing prescription. Please try again.");
    }
  };

  return (
    <div className="p-8 max-w-7xl mx-auto">
      <div className="flex justify-between items-center mb-8">
        <div>
          <h1 className="text-2xl font-bold text-slate-800">Pharmacy Dashboard</h1>
          <p className="text-slate-500 mt-1">Manage and dispense pending prescriptions.</p>
        </div>
        <div className="bg-indigo-50 text-indigo-700 px-4 py-2 rounded-lg font-bold flex items-center shadow-sm">
          <Pill className="w-5 h-5 mr-2" />
          {prescriptions.length} Pending
        </div>
      </div>

      {loading ? (
        <div className="p-8 text-center text-slate-500">Loading pending prescriptions...</div>
      ) : prescriptions.length === 0 ? (
        <div className="bg-white rounded-xl shadow-sm border border-slate-200 p-12 text-center">
          <div className="w-16 h-16 bg-emerald-100 rounded-full flex items-center justify-center mx-auto mb-4">
            <CheckCircle className="w-8 h-8 text-emerald-600" />
          </div>
          <h3 className="text-xl font-bold text-slate-800 mb-2">All Caught Up!</h3>
          <p className="text-slate-500">There are no pending prescriptions to dispense.</p>
        </div>
      ) : (
        <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
          {prescriptions.map((prescription) => (
            <div key={prescription.id} className="card bg-white hover:shadow-lg transition-shadow border-l-4 border-indigo-500">
              <div className="p-5 border-b border-slate-100 bg-slate-50 flex justify-between items-start">
                <div>
                  <p className="text-xs text-slate-500 uppercase font-semibold">Patient</p>
                  <h3 className="font-bold text-lg text-slate-800">{prescription.patientName}</h3>
                </div>
                <div className="text-right">
                  <span className="text-xs font-semibold bg-amber-100 text-amber-800 px-2.5 py-1 rounded-full inline-flex items-center">
                    <Clock className="w-3 h-3 mr-1" /> {prescription.status}
                  </span>
                  <p className="text-xs text-slate-500 mt-2">
                    {new Date(prescription.createdAt).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })}
                  </p>
                </div>
              </div>
              
              <div className="p-5">
                <p className="text-xs text-slate-500 uppercase font-semibold mb-3">Prescribed By: Dr. {prescription.doctorName}</p>
                
                <div className="space-y-4">
                  {prescription.items.map(item => {
                    const isChecked = (checkedItems[prescription.id] || []).includes(item.id);
                    return (
                      <div key={item.id} className="flex items-start justify-between p-3 border border-slate-200 rounded-lg hover:bg-slate-50 transition-colors">
                        <div className="flex-1 pr-4">
                          <h4 className="font-bold text-slate-800">{item.medicationName} <span className="text-sm font-normal text-slate-500">({item.form})</span></h4>
                          <p className="text-sm text-slate-600 italic mt-1">"{item.instructions}"</p>
                        </div>
                        <div className="flex space-x-2">
                          <button
                            onClick={() => toggleItem(prescription.id, item.id)}
                            className={`p-2 rounded-full transition-colors ${isChecked ? 'bg-emerald-100 text-emerald-700' : 'bg-slate-100 text-slate-400 hover:bg-emerald-50 hover:text-emerald-600'}`}
                            title="Mark Available & Dispense"
                          >
                            <Check className="w-5 h-5" />
                          </button>
                          <button
                            onClick={() => {
                              // If checked, uncheck it
                              if (isChecked) toggleItem(prescription.id, item.id);
                            }}
                            className={`p-2 rounded-full transition-colors ${!isChecked ? 'bg-red-100 text-red-700' : 'bg-slate-100 text-slate-400 hover:bg-red-50 hover:text-red-600'}`}
                            title="Mark Unavailable"
                          >
                            <X className="w-5 h-5" />
                          </button>
                        </div>
                      </div>
                    );
                  })}
                </div>
              </div>

              <div className="p-4 border-t border-slate-100 bg-slate-50">
                <button
                  onClick={() => handleCompleteDispense(prescription.id)}
                  className="w-full btn-primary flex items-center justify-center py-2.5"
                >
                  <CheckCircle className="w-4 h-4 mr-2" />
                  Complete Prescription
                </button>
              </div>
            </div>
          ))}
        </div>
      )}
    </div>
  );
};

export default PharmacyDashboard;
