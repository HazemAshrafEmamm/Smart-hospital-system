import React, { useState } from 'react';
import { useNavigate, Link } from 'react-router-dom';
import { useAuth } from '../hooks/useAuth';
import axiosInstance from '../api/axiosInstance';
import { Activity } from 'lucide-react';

const LoginPage = () => {
  const [email, setEmail] = useState('admin@hospital.com');
  const [password, setPassword] = useState('123456');
  const [error, setError] = useState('');
  const [isLoading, setIsLoading] = useState(false);
  const { login } = useAuth();
  const navigate = useNavigate();

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError('');
    setIsLoading(true);

    try {
      const trimmedEmail = email.trim();
      const response = await axiosInstance.post('/auth/login', { email: trimmedEmail, password });
      login(response.data);
      
      // Redirect based on role
      const role = response.data.role;
      switch (role) {
        case 'Admin': navigate('/admin'); break;
        case 'Doctor':
        case 'Nurse': navigate('/medical'); break;
        case 'Pharmacist': navigate('/pharmacy'); break;
        case 'Patient': navigate('/patient'); break;
        default: navigate('/');
      }
    } catch (err: any) {
      setError(err.response?.data?.message || 'Invalid credentials');
    } finally {
      setIsLoading(false);
    }
  };

  return (
    <div className="min-h-screen flex items-center justify-center bg-gray-50 py-12 px-4 sm:px-6 lg:px-8">
      <div className="max-w-md w-full space-y-8 bg-white p-10 rounded-xl shadow-sm border border-slate-200">
        <div className="flex flex-col items-center">
          <div className="h-12 w-12 rounded-full bg-indigo-100 flex items-center justify-center mb-4">
            <Activity className="h-8 w-8 text-indigo-600" />
          </div>
          <h2 className="text-center text-3xl font-extrabold text-slate-800">
            Smart Hospital
          </h2>
          <p className="mt-2 text-center text-sm text-slate-500">
            Sign in to access your dashboard
          </p>
        </div>
        
        <form className="mt-8 space-y-6" onSubmit={handleSubmit}>
          {error && (
            <div className="bg-red-50 border border-red-200 text-red-600 text-sm p-3 rounded-md text-center">
              {error}
            </div>
          )}
          
          <div className="space-y-4">
            <div>
              <label className="block text-sm font-medium text-slate-700 mb-1">Email Address</label>
              <input
                type="email"
                required
                className="input-field"
                value={email}
                onChange={(e) => setEmail(e.target.value)}
              />
            </div>
            <div>
              <label className="block text-sm font-medium text-slate-700 mb-1">Password</label>
              <input
                type="password"
                required
                className="input-field"
                value={password}
                onChange={(e) => setPassword(e.target.value)}
              />
            </div>
          </div>

          <div>
            <button
              type="submit"
              disabled={isLoading}
              className="w-full btn-primary flex justify-center py-2.5"
            >
              {isLoading ? 'Signing in...' : 'Sign in'}
            </button>
          </div>
          
          <div className="text-center text-sm text-slate-600 mt-4">
            Are you a new patient?{' '}
            <Link to="/register" className="font-medium text-indigo-600 hover:text-indigo-500">
              Register here
            </Link>
          </div>
          
          <div className="mt-8 pt-6 border-t border-slate-200">
            <p className="text-xs text-slate-500 text-center mb-4 uppercase tracking-wider font-bold">Try the Demo (Password: 123456)</p>
            <div className="grid grid-cols-2 gap-3 sm:grid-cols-3">
              <button type="button" onClick={() => setEmail('admin@hospital.com')} className="text-xs bg-slate-100 hover:bg-indigo-50 hover:text-indigo-700 px-3 py-2 rounded-lg text-slate-600 font-medium transition-colors text-center border border-slate-200">
                <span className="block font-bold">Admin</span> IoT & Security
              </button>
              <button type="button" onClick={() => setEmail('doctor@hospital.com')} className="text-xs bg-slate-100 hover:bg-indigo-50 hover:text-indigo-700 px-3 py-2 rounded-lg text-slate-600 font-medium transition-colors text-center border border-slate-200">
                <span className="block font-bold">Doctor</span> Outpatient & Prescribe
              </button>
              <button type="button" onClick={() => setEmail('nurse@hospital.com')} className="text-xs bg-slate-100 hover:bg-indigo-50 hover:text-indigo-700 px-3 py-2 rounded-lg text-slate-600 font-medium transition-colors text-center border border-slate-200">
                <span className="block font-bold">Nurse</span> Inpatient & Vitals
              </button>
              <button type="button" onClick={() => setEmail('pharmacist@hospital.com')} className="text-xs bg-slate-100 hover:bg-indigo-50 hover:text-indigo-700 px-3 py-2 rounded-lg text-slate-600 font-medium transition-colors text-center border border-slate-200">
                <span className="block font-bold">Pharmacist</span> Dispense
              </button>
              <button type="button" onClick={() => setEmail('patient@hospital.com')} className="text-xs bg-slate-100 hover:bg-indigo-50 hover:text-indigo-700 px-3 py-2 rounded-lg text-slate-600 font-medium transition-colors text-center border border-slate-200 sm:col-span-2">
                <span className="block font-bold">Patient</span> Smart Tablet & Portal
              </button>
            </div>
          </div>
        </form>
      </div>
    </div>
  );
};

export default LoginPage;
