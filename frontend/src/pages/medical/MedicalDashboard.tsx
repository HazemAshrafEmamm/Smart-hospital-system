import React, { useState, useEffect } from 'react';
import axiosInstance from '../../api/axiosInstance';
import { Calendar, Video, Activity, BedDouble, FileText, Pill, Plus, Trash2, X } from 'lucide-react';

interface Appointment {
  id: number;
  patientId: number;
  patientName: string;
  scheduledTime: string;
  type: string;
  status: string;
  meetingLink: string | null;
}

interface Inpatient {
  id: number;
  fullName: string;
  roomNumber: string;
  bloodType: string;
}

interface MedicationInventory {
  id: number;
  name: string;
  form: string;
  unit: string;
  quantityInStock: number;
  isAvailable: boolean;
}

const MedicalDashboard = () => {
  const [appointments, setAppointments] = useState<Appointment[]>([]);
  const [inpatients, setInpatients] = useState<Inpatient[]>([]);
  const [inventory, setInventory] = useState<MedicationInventory[]>([]);
  const [loading, setLoading] = useState(true);

  // Modal State
  const [isPrescribeModalOpen, setIsPrescribeModalOpen] = useState(false);
  const [selectedAppointment, setSelectedAppointment] = useState<Appointment | null>(null);
  const [prescriptionItems, setPrescriptionItems] = useState<{ medicationId: number; instructions: string }[]>([]);

  useEffect(() => {
    const fetchData = async () => {
      try {
        const [apptsRes, inpatientsRes, invRes] = await Promise.all([
          axiosInstance.get('/Medical/appointments'),
          axiosInstance.get('/Medical/patients/inpatients'),
          axiosInstance.get('/Medical/inventory')
        ]);
        setAppointments(apptsRes.data);
        setInpatients(inpatientsRes.data);
        setInventory(invRes.data);
      } catch (error) {
        console.error("Failed to fetch medical data:", error);
      } finally {
        setLoading(false);
      }
    };

    fetchData();
  }, []);

  const completeAppointment = async (id: number) => {
    try {
      await axiosInstance.put(`/Medical/appointments/${id}/status`, '"Completed"', {
        headers: { 'Content-Type': 'application/json' }
      });
      const apptsRes = await axiosInstance.get('/Medical/appointments');
      setAppointments(apptsRes.data);
    } catch (error) {
      console.error("Failed to complete appointment:", error);
    }
  };

  const handleOpenPrescribe = (appt: Appointment) => {
    setSelectedAppointment(appt);
    setPrescriptionItems([{ medicationId: 0, instructions: '' }]);
    setIsPrescribeModalOpen(true);
  };

  const handleSubmitPrescription = async () => {
    if (!selectedAppointment) return;
    
    // Filter out items where med isn't selected
    const validItems = prescriptionItems.filter(i => i.medicationId !== 0);
    if (validItems.length === 0) {
      alert("Please select at least one medication.");
      return;
    }

    try {
      await axiosInstance.post('/Medical/prescriptions', {
        appointmentId: selectedAppointment.id,
        patientId: selectedAppointment.patientId,
        items: validItems
      });
      alert("Prescription submitted to Pharmacy successfully.");
      setIsPrescribeModalOpen(false);
      setSelectedAppointment(null);
    } catch (error) {
      console.error("Failed to submit prescription:", error);
      alert("Failed to submit prescription.");
    }
  };

  const addItemRow = () => setPrescriptionItems([...prescriptionItems, { medicationId: 0, instructions: '' }]);
  const removeItemRow = (index: number) => setPrescriptionItems(prescriptionItems.filter((_, i) => i !== index));
  const updateItemRow = (index: number, field: string, value: string | number) => {
    const newItems = [...prescriptionItems];
    newItems[index] = { ...newItems[index], [field]: value };
    setPrescriptionItems(newItems);
  };

  if (loading) return <div className="p-8 text-center text-slate-500">Loading medical dashboard...</div>;

  return (
    <div className="space-y-6 relative">
      <div>
        <h2 className="text-2xl font-bold text-slate-800">Medical Dashboard</h2>
        <p className="text-slate-500">Manage your appointments and monitor inpatients.</p>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
        {/* Outpatient Appointments Section */}
        <div className="card flex flex-col h-[600px]">
          <div className="px-6 py-4 border-b border-slate-200 bg-slate-50 flex items-center justify-between">
            <h3 className="text-lg font-semibold text-slate-800 flex items-center">
              <Calendar className="w-5 h-5 mr-2 text-indigo-600" />
              Today's Appointments
            </h3>
            <span className="bg-indigo-100 text-indigo-800 text-xs font-medium px-2.5 py-0.5 rounded-full">
              {appointments.filter(a => a.status === 'Scheduled').length} Pending
            </span>
          </div>
          <div className="flex-1 overflow-y-auto p-4 space-y-4">
            {appointments.length === 0 ? (
              <p className="text-center text-slate-500 py-8">No appointments scheduled.</p>
            ) : (
              appointments.map(appt => (
                <div key={appt.id} className="border border-slate-200 rounded-lg p-4 hover:shadow-sm transition-shadow">
                  <div className="flex justify-between items-start mb-2">
                    <div>
                      <h4 className="font-medium text-slate-800">{appt.patientName}</h4>
                      <p className="text-sm text-slate-500">
                        {new Date(appt.scheduledTime).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })} • {new Date(appt.scheduledTime).toLocaleDateString()}
                      </p>
                    </div>
                    <span className={`text-xs font-medium px-2.5 py-0.5 rounded-full ${
                      appt.status === 'Completed' ? 'bg-green-100 text-green-800' : 'bg-amber-100 text-amber-800'
                    }`}>
                      {appt.status}
                    </span>
                  </div>
                  
                  <div className="flex items-center justify-between mt-4">
                    <span className="text-xs font-medium text-slate-500 bg-slate-100 px-2 py-1 rounded">
                      {appt.type}
                    </span>
                    
                    <div className="space-x-2">
                      {appt.type === 'Online' && appt.meetingLink && appt.status !== 'Completed' && (
                        <a 
                          href={appt.meetingLink} 
                          target="_blank" 
                          rel="noopener noreferrer"
                          className="inline-flex items-center px-3 py-1.5 text-sm font-medium text-white bg-blue-600 rounded-md hover:bg-blue-700"
                        >
                          <Video className="w-4 h-4 mr-1.5" />
                          Join Call
                        </a>
                      )}
                      
                      {appt.status !== 'Completed' && (
                        <button 
                          onClick={() => completeAppointment(appt.id)}
                          className="inline-flex items-center px-3 py-1.5 text-sm font-medium text-slate-700 bg-white border border-slate-300 rounded-md hover:bg-slate-50"
                        >
                          Mark Done
                        </button>
                      )}

                      {appt.status === 'Completed' && (
                        <button 
                          onClick={() => handleOpenPrescribe(appt)}
                          className="inline-flex items-center px-3 py-1.5 text-sm font-medium text-white bg-indigo-600 rounded-md hover:bg-indigo-700"
                        >
                          <Pill className="w-4 h-4 mr-1.5" />
                          Prescribe
                        </button>
                      )}
                    </div>
                  </div>
                </div>
              ))
            )}
          </div>
        </div>

        {/* Inpatient Monitoring Section */}
        <div className="card flex flex-col h-[600px]">
          <div className="px-6 py-4 border-b border-slate-200 bg-slate-50 flex items-center justify-between">
            <h3 className="text-lg font-semibold text-slate-800 flex items-center">
              <BedDouble className="w-5 h-5 mr-2 text-indigo-600" />
              Inpatient Monitoring
            </h3>
            <span className="bg-indigo-100 text-indigo-800 text-xs font-medium px-2.5 py-0.5 rounded-full">
              {inpatients.length} Admitted
            </span>
          </div>
          <div className="flex-1 overflow-y-auto p-4 space-y-4">
            {inpatients.length === 0 ? (
              <p className="text-center text-slate-500 py-8">No patients currently admitted.</p>
            ) : (
              inpatients.map(patient => (
                <div key={patient.id} className="border border-slate-200 rounded-lg p-4 flex items-center justify-between hover:bg-slate-50 transition-colors cursor-pointer">
                  <div className="flex items-center space-x-4">
                    <div className="h-10 w-10 rounded-full bg-slate-200 flex items-center justify-center text-slate-600 font-bold">
                      {patient.roomNumber}
                    </div>
                    <div>
                      <h4 className="font-medium text-slate-800">{patient.fullName}</h4>
                      <div className="flex items-center text-xs text-slate-500 space-x-2 mt-1">
                        <span className="flex items-center"><Activity className="w-3 h-3 mr-1"/> Stable</span>
                        <span>•</span>
                        <span className="text-red-500 font-medium">Type {patient.bloodType}</span>
                      </div>
                    </div>
                  </div>
                  <button className="text-indigo-600 hover:text-indigo-800 bg-indigo-50 px-3 py-1.5 rounded-md text-sm font-medium">
                    View Vitals
                  </button>
                </div>
              ))
            )}
          </div>
        </div>
      </div>

      {/* Prescribe Modal */}
      {isPrescribeModalOpen && selectedAppointment && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-slate-900/50 backdrop-blur-sm">
          <div className="bg-white rounded-xl shadow-xl w-full max-w-2xl overflow-hidden flex flex-col max-h-[90vh]">
            <div className="px-6 py-4 border-b border-slate-200 flex justify-between items-center bg-slate-50">
              <h3 className="text-lg font-bold text-slate-800 flex items-center">
                <Pill className="w-5 h-5 mr-2 text-indigo-600" />
                Write Prescription for {selectedAppointment.patientName}
              </h3>
              <button onClick={() => setIsPrescribeModalOpen(false)} className="text-slate-400 hover:text-slate-600">
                <X className="w-5 h-5" />
              </button>
            </div>
            
            <div className="p-6 flex-1 overflow-y-auto">
              <div className="space-y-4">
                {prescriptionItems.map((item, index) => (
                  <div key={index} className="flex space-x-3 items-start bg-slate-50 p-4 rounded-lg border border-slate-200">
                    <div className="flex-1 space-y-3">
                      <div>
                        <label className="block text-sm font-medium text-slate-700 mb-1">Medication</label>
                        <select 
                          className="w-full border border-slate-300 rounded-lg px-3 py-2 text-sm focus:ring-2 focus:ring-indigo-500 outline-none"
                          value={item.medicationId}
                          onChange={(e) => updateItemRow(index, 'medicationId', parseInt(e.target.value))}
                        >
                          <option value={0}>Select a medication...</option>
                          {inventory.map(med => (
                            <option key={med.id} value={med.id} disabled={!med.isAvailable}>
                              {med.name} ({med.form}) {med.isAvailable ? '' : '- OUT OF STOCK'}
                            </option>
                          ))}
                        </select>
                      </div>
                      <div>
                        <label className="block text-sm font-medium text-slate-700 mb-1">Instructions</label>
                        <input 
                          type="text" 
                          placeholder="e.g., Take 1 pill every 8 hours after meals"
                          className="w-full border border-slate-300 rounded-lg px-3 py-2 text-sm focus:ring-2 focus:ring-indigo-500 outline-none"
                          value={item.instructions}
                          onChange={(e) => updateItemRow(index, 'instructions', e.target.value)}
                        />
                      </div>
                    </div>
                    {prescriptionItems.length > 1 && (
                      <button 
                        onClick={() => removeItemRow(index)}
                        className="mt-7 p-2 text-red-500 hover:bg-red-50 rounded-lg"
                      >
                        <Trash2 className="w-5 h-5" />
                      </button>
                    )}
                  </div>
                ))}

                <button 
                  onClick={addItemRow}
                  className="w-full py-3 border-2 border-dashed border-slate-300 rounded-lg text-slate-500 font-medium hover:border-indigo-500 hover:text-indigo-600 transition-colors flex items-center justify-center"
                >
                  <Plus className="w-5 h-5 mr-2" /> Add Another Medication
                </button>
              </div>
            </div>

            <div className="px-6 py-4 border-t border-slate-200 bg-slate-50 flex justify-end space-x-3">
              <button 
                onClick={() => setIsPrescribeModalOpen(false)}
                className="px-4 py-2 text-slate-600 font-medium hover:bg-slate-100 rounded-lg"
              >
                Cancel
              </button>
              <button 
                onClick={handleSubmitPrescription}
                className="btn-primary"
              >
                Send to Pharmacy
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
};

export default MedicalDashboard;
