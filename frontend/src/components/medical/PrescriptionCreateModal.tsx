import React, { useState, useEffect } from 'react';
import axiosInstance from '../../api/axiosInstance';
import { X, Check, Plus, Trash2 } from 'lucide-react';
import { useAuth } from '../../hooks/useAuth';

interface PrescriptionCreateModalProps {
  isOpen: boolean;
  onClose: () => void;
  appointmentId: number | null;
  patientId: number | null;
  patientName: string;
  onSuccess: () => void;
}

interface Medication {
  id: number;
  name: string;
  form: string;
  unit: string;
  quantityInStock: number;
  isAvailable: boolean;
}

interface PrescriptionItemForm {
  medicationId: number;
  medicationName: string; // just for UI binding
  formDetails: string;
  instructions: string;
}

const PrescriptionCreateModal: React.FC<PrescriptionCreateModalProps> = ({ isOpen, onClose, appointmentId, patientId, patientName, onSuccess }) => {
  const { user } = useAuth();
  const [inventory, setInventory] = useState<Medication[]>([]);
  const [items, setItems] = useState<PrescriptionItemForm[]>([
    { medicationId: 0, medicationName: '', formDetails: '', instructions: '' }
  ]);
  const [loading, setLoading] = useState(false);

  useEffect(() => {
    if (isOpen) {
      fetchInventory();
      // Reset form when modal opens
      setItems([{ medicationId: 0, medicationName: '', formDetails: '', instructions: '' }]);
    }
  }, [isOpen]);

  const fetchInventory = async () => {
    try {
      const res = await axiosInstance.get('/Medical/inventory');
      setInventory(res.data);
    } catch (err) {
      console.error("Failed to fetch inventory", err);
    }
  };

  if (!isOpen || !patientId || !appointmentId) return null;

  const handleMedicationSelect = (index: number, selectedName: string) => {
    const med = inventory.find(m => m.name === selectedName);
    const newItems = [...items];
    
    if (med) {
      newItems[index] = {
        ...newItems[index],
        medicationId: med.id,
        medicationName: med.name,
        formDetails: `${med.form} (${med.unit})`
      };
    } else {
      newItems[index] = {
        ...newItems[index],
        medicationId: 0,
        medicationName: selectedName,
        formDetails: ''
      };
    }
    setItems(newItems);
  };

  const handleInstructionChange = (index: number, instructions: string) => {
    const newItems = [...items];
    newItems[index].instructions = instructions;
    setItems(newItems);
  };

  const addItem = () => {
    setItems([...items, { medicationId: 0, medicationName: '', formDetails: '', instructions: '' }]);
  };

  const removeItem = (index: number) => {
    const newItems = items.filter((_, i) => i !== index);
    setItems(newItems);
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    
    const validItems = items.filter(i => i.medicationId > 0 && i.instructions.trim() !== '');
    if (validItems.length === 0) {
      alert("Please select at least one medication from the list and provide instructions.");
      return;
    }

    setLoading(true);
    try {
      await axiosInstance.post('/Medical/prescriptions', {
        appointmentId,
        patientId,
        doctorId: user?.userId,
        items: validItems.map(i => ({
          medicationId: i.medicationId,
          instructions: i.instructions
        }))
      });
      onSuccess();
      onClose();
    } catch (err) {
      console.error("Failed to create prescription:", err);
      alert("Failed to submit prescription.");
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-black bg-opacity-50">
      <div className="bg-white rounded-xl shadow-2xl w-full max-w-2xl overflow-hidden max-h-[90vh] flex flex-col">
        <div className="px-6 py-4 border-b border-slate-200 flex justify-between items-center bg-slate-50">
          <div>
            <h3 className="text-lg font-bold text-slate-800">Write Prescription</h3>
            <p className="text-xs text-slate-500">For Patient: <span className="font-semibold text-indigo-700">{patientName}</span></p>
          </div>
          <button onClick={onClose} className="text-slate-400 hover:text-slate-600">
            <X className="w-5 h-5" />
          </button>
        </div>

        <div className="flex-1 overflow-y-auto p-6">
          <form id="rx-form" onSubmit={handleSubmit} className="space-y-6">
            
            {items.map((item, index) => (
              <div key={index} className="p-4 border border-slate-200 rounded-lg bg-slate-50 relative">
                {items.length > 1 && (
                  <button 
                    type="button"
                    onClick={() => removeItem(index)}
                    className="absolute top-4 right-4 text-slate-400 hover:text-red-500 transition-colors"
                  >
                    <Trash2 className="w-4 h-4" />
                  </button>
                )}
                
                <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                  <div>
                    <label className="block text-sm font-medium text-slate-700 mb-1">Search Medication</label>
                    <input 
                      type="text" 
                      list="medication-list"
                      className="w-full px-3 py-2 border border-slate-300 rounded-md focus:outline-none focus:ring-2 focus:ring-indigo-500" 
                      placeholder="Type to search..."
                      value={item.medicationName}
                      onChange={e => handleMedicationSelect(index, e.target.value)}
                    />
                    <datalist id="medication-list">
                      {inventory.filter(m => m.isAvailable).map(med => (
                        <option key={med.id} value={med.name} />
                      ))}
                    </datalist>
                  </div>
                  <div>
                    <label className="block text-sm font-medium text-slate-700 mb-1">Form / Details (Auto-filled)</label>
                    <input 
                      type="text" 
                      readOnly
                      className="w-full px-3 py-2 border border-slate-200 rounded-md bg-slate-100 text-slate-500 cursor-not-allowed" 
                      placeholder="Selected medication details"
                      value={item.formDetails}
                    />
                  </div>
                  <div className="md:col-span-2">
                    <label className="block text-sm font-medium text-slate-700 mb-1">Instructions for Patient</label>
                    <textarea 
                      rows={2}
                      required
                      className="w-full px-3 py-2 border border-slate-300 rounded-md focus:outline-none focus:ring-2 focus:ring-indigo-500" 
                      placeholder="e.g. Take 1 tablet every 8 hours after meals."
                      value={item.instructions}
                      onChange={e => handleInstructionChange(index, e.target.value)}
                    />
                  </div>
                </div>
              </div>
            ))}

            <button 
              type="button" 
              onClick={addItem}
              className="inline-flex items-center text-sm font-medium text-indigo-600 hover:text-indigo-800"
            >
              <Plus className="w-4 h-4 mr-1" />
              Add another medication
            </button>

          </form>
        </div>

        <div className="px-6 py-4 border-t border-slate-200 bg-slate-50 flex justify-end space-x-3">
          <button type="button" onClick={onClose} className="px-4 py-2 border border-slate-300 text-slate-700 rounded-md hover:bg-slate-50 font-medium">
            Cancel
          </button>
          <button type="submit" form="rx-form" disabled={loading} className="px-4 py-2 bg-indigo-600 text-white rounded-md hover:bg-indigo-700 font-medium flex items-center">
            {loading ? 'Submitting...' : <><Check className="w-4 h-4 mr-2" /> Send to Pharmacy</>}
          </button>
        </div>
      </div>
    </div>
  );
};

export default PrescriptionCreateModal;
