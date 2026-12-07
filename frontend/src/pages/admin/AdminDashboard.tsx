import React, { useState, useEffect } from 'react';
import axiosInstance from '../../api/axiosInstance';
import { Shield, Activity, Users } from 'lucide-react';

interface User {
  id: number;
  fullName: string;
  email: string;
  role: string;
  isActive: boolean;
  isPresent: boolean;
  createdAt: string;
}

const AdminDashboard = () => {
  const [users, setUsers] = useState<User[]>([]);
  const [loading, setLoading] = useState(true);

  const fetchUsers = async () => {
    try {
      const response = await axiosInstance.get('/Admin/users');
      setUsers(response.data);
    } catch (error) {
      console.error("Error fetching users:", error);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchUsers();
  }, []);

  if (loading) return <div className="p-8 text-center">Loading dashboard...</div>;

  return (
    <div className="space-y-6">
      <div className="flex justify-between items-center">
        <div>
          <h2 className="text-2xl font-bold text-slate-800">Admin Dashboard</h2>
          <p className="text-slate-500">Manage hospital staff and monitor system activity.</p>
        </div>
      </div>

      <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
        <div className="card p-6 flex items-center space-x-4 border-0 shadow-sm">
          <div className="p-3 bg-blue-100 text-blue-600 rounded-lg">
            <Users className="w-8 h-8" />
          </div>
          <div>
            <p className="text-sm font-medium text-slate-500">Total Users</p>
            <p className="text-2xl font-bold text-slate-800">{users.length}</p>
          </div>
        </div>
        <div className="card p-6 flex items-center space-x-4 border-0 shadow-sm">
          <div className="p-3 bg-green-100 text-green-600 rounded-lg">
            <Activity className="w-8 h-8" />
          </div>
          <div>
            <p className="text-sm font-medium text-slate-500">Active Staff</p>
            <p className="text-2xl font-bold text-slate-800">{users.filter(u => u.isActive && u.role !== 'Patient').length}</p>
          </div>
        </div>
        <div className="card p-6 flex items-center space-x-4 border-0 shadow-sm">
          <div className="p-3 bg-purple-100 text-purple-600 rounded-lg">
            <Shield className="w-8 h-8" />
          </div>
          <div>
            <p className="text-sm font-medium text-slate-500">System Status</p>
            <p className="text-2xl font-bold text-slate-800">Healthy</p>
          </div>
        </div>
      </div>

      <div className="card border-0 shadow-sm mt-8">
        <div className="px-6 py-4 border-b border-slate-100">
          <h3 className="text-lg font-semibold text-slate-800">Live Staff Presence</h3>
          <p className="text-sm text-slate-500">Currently checked-in hospital staff</p>
        </div>
        <div className="overflow-x-auto">
          <table className="w-full text-left border-collapse">
            <thead>
              <tr className="text-slate-500 text-sm border-b border-slate-100 bg-slate-50/50">
                <th className="px-6 py-3 font-medium">Name</th>
                <th className="px-6 py-3 font-medium">Role</th>
                <th className="px-6 py-3 font-medium">Status</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-50 text-sm">
              {users.filter(u => u.role !== 'Patient' && u.isActive).map((staff) => (
                <tr key={staff.id} className="hover:bg-slate-50/50 transition-colors">
                  <td className="px-6 py-4 font-medium text-slate-700">
                    {staff.fullName}
                  </td>
                  <td className="px-6 py-4">
                    <span className="inline-flex items-center px-2.5 py-1 rounded-full text-xs font-medium bg-indigo-50 text-indigo-600 border border-indigo-100">
                      {staff.role}
                    </span>
                  </td>
                  <td className="px-6 py-4">
                    {staff.isPresent ? (
                      <span className="inline-flex items-center text-xs font-medium text-emerald-600 bg-emerald-50 px-2 py-1 rounded-full border border-emerald-100">
                        <span className="w-2 h-2 bg-emerald-500 rounded-full mr-1.5 shadow-sm"></span>
                        Checked In
                      </span>
                    ) : (
                      <span className="inline-flex items-center text-xs font-medium text-slate-500 bg-slate-100 px-2 py-1 rounded-full border border-slate-200">
                        <span className="w-2 h-2 bg-slate-400 rounded-full mr-1.5"></span>
                        Not Checked In
                      </span>
                    )}
                  </td>
                </tr>
              ))}
              {users.filter(u => u.role !== 'Patient' && u.isActive).length === 0 && (
                <tr>
                  <td colSpan={3} className="px-6 py-8 text-center text-slate-500">
                    No active staff found.
                  </td>
                </tr>
              )}
            </tbody>
          </table>
        </div>
      </div>
    </div>
  );
};

export default AdminDashboard;
