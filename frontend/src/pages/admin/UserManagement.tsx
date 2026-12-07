import React, { useState, useEffect } from 'react';
import axiosInstance from '../../api/axiosInstance';
import { useAuth } from '../../hooks/useAuth';
import { UserPlus, Power, Trash2, Pencil } from 'lucide-react';

interface User {
  id: number;
  fullName: string;
  email: string;
  role: string;
  isActive: boolean;
  createdAt: string;
}

const UserManagement = () => {
  const [users, setUsers] = useState<User[]>([]);
  const [loading, setLoading] = useState(true);
  const [showModal, setShowModal] = useState(false);
  const { user: currentUser } = useAuth();
  
  const [formData, setFormData] = useState({
    fullName: '',
    email: '',
    password: '',
    role: 'Doctor',
    specialization: '', // specific for doctor
    licenseNumber: '' // specific for doctor
  });

  const [showEditModal, setShowEditModal] = useState(false);
  const [editingUser, setEditingUser] = useState<User | null>(null);
  const [editFormData, setEditFormData] = useState({
    fullName: '',
    email: '',
    password: '',
    role: ''
  });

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

  const handleCreateStaff = async (e: React.FormEvent) => {
    e.preventDefault();
    try {
      await axiosInstance.post('/Admin/users', formData);
      setShowModal(false);
      setFormData({ fullName: '', email: '', password: '', role: 'Doctor', specialization: '', licenseNumber: '' });
      fetchUsers(); // Refresh list
    } catch (error) {
      console.error("Error creating staff:", error);
      alert("Failed to create user. Ensure email is unique.");
    }
  };

  const handleEditClick = (user: User) => {
    setEditingUser(user);
    setEditFormData({
      fullName: user.fullName,
      email: user.email,
      password: '', // Don't populate password; leave blank unless they want to change it
      role: user.role
    });
    setShowEditModal(true);
  };

  const handleUpdateUser = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!editingUser) return;
    
    try {
      await axiosInstance.put(`/Admin/users/${editingUser.id}`, editFormData);
      setShowEditModal(false);
      setEditingUser(null);
      fetchUsers();
    } catch (error) {
      console.error("Error updating user:", error);
      alert("Failed to update user.");
    }
  };

  const handleToggleActive = async (id: number, currentStatus: boolean) => {
    if (currentUser?.id === id) {
      alert("You cannot deactivate your own account!");
      return;
    }
    
    const action = currentStatus ? "deactivate" : "activate";
    if (window.confirm(`Are you sure you want to ${action} this user?`)) {
      try {
        if (currentStatus) {
          await axiosInstance.delete(`/Admin/users/${id}`);
        } else {
          await axiosInstance.put(`/Admin/users/${id}/activate`);
        }
        fetchUsers();
      } catch (error) {
        console.error(`Error ${action}ing user`, error);
      }
    }
  };

  const handleHardDelete = async (id: number) => {
    if (currentUser?.id === id) {
      alert("You cannot delete your own account!");
      return;
    }
    
    if (window.confirm("WARNING: Are you sure you want to completely delete this user? This action cannot be undone.")) {
      try {
        await axiosInstance.delete(`/Admin/users/${id}/hard`);
        fetchUsers();
      } catch (error: any) {
        if (error.response && error.response.data && error.response.data.message) {
          alert(`Error: ${error.response.data.message}`);
        } else {
          alert("An error occurred while trying to delete the user.");
        }
        console.error("Error hard deleting user", error);
      }
    }
  };

  if (loading) return <div className="p-8 text-center">Loading users...</div>;

  return (
    <div className="space-y-6">
      <div className="flex justify-between items-center">
        <div>
          <h2 className="text-2xl font-bold text-slate-800 flex items-center">
            <UserPlus className="w-6 h-6 mr-2 text-indigo-600" />
            User Management
          </h2>
          <p className="text-slate-500">Manage hospital staff and patient accounts</p>
        </div>
        <button onClick={() => setShowModal(true)} className="btn-primary flex items-center">
          <UserPlus className="w-5 h-5 mr-2" />
          Add New User
        </button>
      </div>

      <div className="card border-0 shadow-sm">
        <div className="overflow-x-auto">
          <table className="w-full text-left border-collapse">
            <thead>
              <tr className="text-slate-500 text-sm border-b border-slate-100">
                <th className="px-6 py-4 font-semibold">Full Name</th>
                <th className="px-6 py-4 font-semibold">Email</th>
                <th className="px-6 py-4 font-semibold">Role</th>
                <th className="px-6 py-4 font-semibold">Status</th>
                <th className="px-6 py-4 font-semibold text-right">Actions</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-50 text-sm">
              {users.map((user) => (
                <tr key={user.id} className="hover:bg-slate-50/50 transition-colors">
                  <td className="px-6 py-4 font-medium text-slate-700">
                    {user.fullName}
                  </td>
                  <td className="px-6 py-4 text-slate-500">
                    {user.email}
                  </td>
                  <td className="px-6 py-4">
                    <span className="inline-flex items-center px-2.5 py-1 rounded-full text-xs font-medium bg-indigo-50 text-indigo-600 border border-indigo-100">
                      {user.role}
                    </span>
                  </td>
                  <td className="px-6 py-4">
                    {user.isActive ? (
                      <span className="inline-flex items-center text-xs font-medium text-emerald-600">
                        <span className="w-2 h-2 bg-emerald-500 rounded-full mr-1.5 shadow-sm"></span>
                        Active
                      </span>
                    ) : (
                      <span className="inline-flex items-center text-xs font-medium text-rose-600">
                        <span className="w-2 h-2 bg-rose-500 rounded-full mr-1.5 shadow-sm"></span>
                        Inactive
                      </span>
                    )}
                  </td>
                  <td className="px-6 py-4 text-right space-x-4">
                    <button 
                      onClick={() => handleEditClick(user)}
                      className="text-indigo-600 hover:text-indigo-800 transition-colors"
                      title="Edit User"
                    >
                      <Pencil className="w-4 h-4 inline" />
                    </button>
                    
                    {/* Toggle Activate / Deactivate */}
                    <button 
                      onClick={() => handleToggleActive(user.id, user.isActive)}
                      className={`text-xs font-medium ${user.isActive ? 'text-rose-500 hover:text-rose-700' : 'text-emerald-500 hover:text-emerald-700'} ${currentUser?.id === user.id ? 'opacity-50 cursor-not-allowed' : ''}`}
                      title={user.isActive ? "Deactivate User" : "Activate User"}
                      disabled={currentUser?.id === user.id}
                    >
                      {user.isActive ? <Power className="w-4 h-4 inline" /> : <Power className="w-4 h-4 inline" />}
                    </button>

                    {/* Hard Delete */}
                    <button 
                      onClick={() => handleHardDelete(user.id)}
                      className={`text-slate-400 hover:text-rose-600 transition-colors ${currentUser?.id === user.id ? 'opacity-50 cursor-not-allowed' : ''}`}
                      title="Hard Delete User"
                      disabled={currentUser?.id === user.id}
                    >
                      <Trash2 className="w-4 h-4 inline" />
                    </button>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </div>

      {/* Create Staff Modal Placeholder */}
      {showModal && (
        <div className="fixed inset-0 bg-slate-900/50 backdrop-blur-sm flex items-center justify-center z-50">
          <div className="bg-white rounded-2xl shadow-2xl w-full max-w-md overflow-hidden border border-slate-100">
            <div className="px-6 py-4 border-b border-slate-100 flex justify-between items-center bg-slate-50/50">
              <h3 className="text-lg font-bold text-slate-800">Add Staff Member</h3>
              <button onClick={() => setShowModal(false)} className="text-slate-400 hover:text-slate-600 transition-colors">&times;</button>
            </div>
            <form onSubmit={handleCreateStaff} className="p-6 space-y-4">
              <div>
                <label className="block text-sm font-medium text-slate-700 mb-1">Full Name</label>
                <input required type="text" className="input-field" value={formData.fullName} onChange={e => setFormData({...formData, fullName: e.target.value})} />
              </div>
              <div>
                <label className="block text-sm font-medium text-slate-700 mb-1">Email</label>
                <input required type="email" className="input-field" value={formData.email} onChange={e => setFormData({...formData, email: e.target.value})} />
              </div>
              <div>
                <label className="block text-sm font-medium text-slate-700 mb-1">Password</label>
                <input required type="password" minLength={6} className="input-field" value={formData.password} onChange={e => setFormData({...formData, password: e.target.value})} />
              </div>
              <div>
                <label className="block text-sm font-medium text-slate-700 mb-1">Role</label>
                <select className="input-field" value={formData.role} onChange={e => setFormData({...formData, role: e.target.value})}>
                  <option value="Doctor">Doctor</option>
                  <option value="Nurse">Nurse</option>
                  <option value="Pharmacist">Pharmacist</option>
                  <option value="Admin">Admin</option>
                </select>
              </div>
              
              {formData.role === 'Doctor' && (
                <div className="grid grid-cols-2 gap-4">
                  <div>
                    <label className="block text-sm font-medium text-slate-700 mb-1">Specialization</label>
                    <input required type="text" className="input-field" value={formData.specialization} onChange={e => setFormData({...formData, specialization: e.target.value})} />
                  </div>
                  <div>
                    <label className="block text-sm font-medium text-slate-700 mb-1">License No.</label>
                    <input type="text" className="input-field" placeholder="Optional" value={formData.licenseNumber} onChange={e => setFormData({...formData, licenseNumber: e.target.value})} />
                  </div>
                </div>
              )}
              
              <div className="pt-6 flex justify-end space-x-3">
                <button type="button" onClick={() => setShowModal(false)} className="px-4 py-2 text-sm font-medium text-slate-600 bg-white border border-slate-300 rounded-lg hover:bg-slate-50 transition-colors">Cancel</button>
                <button type="submit" className="btn-primary">Create User</button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* Edit User Modal */}
      {showEditModal && (
        <div className="fixed inset-0 bg-slate-900/50 backdrop-blur-sm flex items-center justify-center z-50">
          <div className="bg-white rounded-2xl shadow-2xl w-full max-w-md overflow-hidden border border-slate-100">
            <div className="px-6 py-4 border-b border-slate-100 flex justify-between items-center bg-slate-50/50">
              <h3 className="text-lg font-bold text-slate-800">Edit User</h3>
              <button onClick={() => setShowEditModal(false)} className="text-slate-400 hover:text-slate-600 transition-colors">&times;</button>
            </div>
            <form onSubmit={handleUpdateUser} className="p-6 space-y-4">
              <div>
                <label className="block text-sm font-medium text-slate-700 mb-1">Full Name</label>
                <input required type="text" className="input-field" value={editFormData.fullName} onChange={e => setEditFormData({...editFormData, fullName: e.target.value})} />
              </div>
              <div>
                <label className="block text-sm font-medium text-slate-700 mb-1">Email</label>
                <input required type="email" className="input-field" value={editFormData.email} onChange={e => setEditFormData({...editFormData, email: e.target.value})} />
              </div>
              <div>
                <label className="block text-sm font-medium text-slate-700 mb-1">New Password</label>
                <input type="password" minLength={6} placeholder="Leave blank to keep current password" className="input-field" value={editFormData.password} onChange={e => setEditFormData({...editFormData, password: e.target.value})} />
              </div>
              <div className="pt-6 flex justify-end space-x-3">
                <button type="button" onClick={() => setShowEditModal(false)} className="px-4 py-2 text-sm font-medium text-slate-600 bg-white border border-slate-300 rounded-lg hover:bg-slate-50 transition-colors">Cancel</button>
                <button type="submit" className="btn-primary">Save Changes</button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
};

export default UserManagement;
