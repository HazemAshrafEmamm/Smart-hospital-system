import React, { useState, useEffect } from 'react';
import axiosInstance from '../../api/axiosInstance';
import { PackageSearch, AlertCircle, Plus } from 'lucide-react';

interface Medication {
  id: number;
  name: string;
  form: string;
  unit: string;
  quantityInStock: number;
  isAvailable: boolean;
}

const PharmacyInventory = () => {
  const [inventory, setInventory] = useState<Medication[]>([]);
  const [loading, setLoading] = useState(true);

  const fetchInventory = async () => {
    try {
      setLoading(true);
      const response = await axiosInstance.get('/Medical/inventory');
      setInventory(response.data);
    } catch (error) {
      console.error("Failed to load inventory", error);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchInventory();
  }, []);

  return (
    <div className="p-8 max-w-7xl mx-auto">
      <div className="flex justify-between items-center mb-8">
        <div>
          <h1 className="text-2xl font-bold text-slate-800">Medication Inventory</h1>
          <p className="text-slate-500 mt-1">Manage stock levels of all medications in the pharmacy.</p>
        </div>
        <button className="btn-primary flex items-center">
          <Plus className="w-5 h-5 mr-2" />
          Add Medication
        </button>
      </div>

      <div className="bg-white rounded-xl shadow-sm border border-slate-200 overflow-hidden">
        {loading ? (
          <div className="p-8 text-center text-slate-500">Loading inventory...</div>
        ) : (
          <table className="w-full text-left border-collapse">
            <thead>
              <tr className="bg-slate-50 border-b border-slate-200 text-sm font-semibold text-slate-600 uppercase tracking-wider">
                <th className="px-6 py-4">Medication Name</th>
                <th className="px-6 py-4">Form</th>
                <th className="px-6 py-4">Unit</th>
                <th className="px-6 py-4">Quantity in Stock</th>
                <th className="px-6 py-4">Status</th>
                <th className="px-6 py-4 text-right">Actions</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100">
              {inventory.length === 0 ? (
                <tr>
                  <td colSpan={6} className="px-6 py-8 text-center text-slate-500">
                    <PackageSearch className="w-12 h-12 text-slate-300 mx-auto mb-3" />
                    No medications found in inventory.
                  </td>
                </tr>
              ) : (
                inventory.map((med) => (
                  <tr key={med.id} className="hover:bg-slate-50 transition-colors">
                    <td className="px-6 py-4 font-medium text-slate-800">{med.name}</td>
                    <td className="px-6 py-4 text-slate-600">{med.form}</td>
                    <td className="px-6 py-4 text-slate-600">{med.unit}</td>
                    <td className="px-6 py-4 text-slate-800 font-bold">{med.quantityInStock}</td>
                    <td className="px-6 py-4">
                      {med.quantityInStock > 0 ? (
                        <span className="inline-flex items-center px-2.5 py-0.5 rounded-full text-xs font-medium bg-emerald-100 text-emerald-800">
                          Available
                        </span>
                      ) : (
                        <span className="inline-flex items-center px-2.5 py-0.5 rounded-full text-xs font-medium bg-red-100 text-red-800">
                          <AlertCircle className="w-3 h-3 mr-1" /> Out of Stock
                        </span>
                      )}
                    </td>
                    <td className="px-6 py-4 text-right">
                      <button className="text-indigo-600 hover:text-indigo-800 font-medium text-sm">Update Stock</button>
                    </td>
                  </tr>
                ))
              )}
            </tbody>
          </table>
        )}
      </div>
    </div>
  );
};

export default PharmacyInventory;
