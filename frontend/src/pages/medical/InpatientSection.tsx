import React, { useState, useEffect } from 'react';
import axiosInstance from '../../api/axiosInstance';
import { DoorClosed, DoorOpen, UserPlus, UserMinus, Activity } from 'lucide-react';
import { Link } from 'react-router-dom';

interface Patient {
  id: number;
  fullName: string;
  assignedRoomId: number | null;
}

interface Room {
  id: number;
  roomNumber: string;
  ward: string;
  lightOn: boolean;
  nurseCallActive: boolean;
  assignedPatients: Patient[];
}

const InpatientSection = () => {
  const [rooms, setRooms] = useState<Room[]>([]);
  const [patients, setPatients] = useState<Patient[]>([]);
  const [loading, setLoading] = useState(true);
  const [selectedPatientId, setSelectedPatientId] = useState<Record<number, string>>({});

  const fetchData = async () => {
    try {
      setLoading(true);
      const [roomsRes, patientsRes] = await Promise.all([
        axiosInstance.get('/Medical/rooms'),
        axiosInstance.get('/Medical/patients')
      ]);
      setRooms(roomsRes.data);
      setPatients(patientsRes.data);
    } catch (error) {
      console.error("Failed to fetch rooms/patients:", error);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchData();
  }, []);

  const handleAssign = async (roomId: number) => {
    const patientId = selectedPatientId[roomId];
    if (!patientId) return alert("Please select a patient first.");

    try {
      await axiosInstance.post(`/Medical/rooms/${roomId}/assign/${patientId}`);
      setSelectedPatientId(prev => ({ ...prev, [roomId]: '' }));
      fetchData();
    } catch (error) {
      console.error("Failed to assign patient:", error);
      alert("Error assigning patient to room.");
    }
  };

  const handleUnassign = async (patientId: number) => {
    if (!window.confirm("Discharge patient from this ward?")) return;
    try {
      await axiosInstance.post(`/Medical/rooms/unassign/${patientId}`);
      fetchData();
    } catch (error) {
      console.error("Failed to unassign patient:", error);
      alert("Error unassigning patient.");
    }
  };

  const unassignedPatients = patients.filter(p => p.assignedRoomId === null);

  if (loading && rooms.length === 0) return <div className="p-8 text-slate-500">Loading Inpatient Wards...</div>;

  return (
    <div className="p-8 max-w-7xl mx-auto space-y-6">
      <div className="flex justify-between items-center mb-6">
        <div>
          <h2 className="text-2xl font-bold text-slate-800">Inpatient Wards (Bed Management)</h2>
          <p className="text-slate-500">Manage hospital beds, admit patients, and monitor wards.</p>
        </div>
        <Link to="/medical/vitals" className="btn-primary flex items-center bg-rose-600 hover:bg-rose-700 border-none">
          <Activity className="w-4 h-4 mr-2" /> Monitor Ambulance Vitals
        </Link>
      </div>

      <div className="grid grid-cols-1 md:grid-cols-2 xl:grid-cols-3 gap-6">
        {rooms.length === 0 ? (
          <div className="col-span-full card p-12 text-center text-slate-500 bg-white">
            <DoorOpen className="w-12 h-12 text-slate-300 mx-auto mb-4" />
            <p>No rooms found in the hospital.</p>
          </div>
        ) : (
          rooms.map(room => {
            const isOccupied = room.assignedPatients.length > 0;
            const currentPatient = isOccupied ? room.assignedPatients[0] : null;

            return (
              <div key={room.id} className={`card border-t-4 ${isOccupied ? 'border-t-indigo-500' : 'border-t-green-500'} flex flex-col`}>
                <div className="p-5 border-b border-slate-200 bg-slate-50 flex justify-between items-start">
                  <div>
                    <h3 className="font-bold text-slate-800 text-lg flex items-center">
                      {isOccupied ? <DoorClosed className="w-5 h-5 mr-2 text-indigo-500" /> : <DoorOpen className="w-5 h-5 mr-2 text-green-500" />}
                      Room {room.roomNumber}
                    </h3>
                    <p className="text-xs text-slate-500 font-medium mt-1">{room.ward} Ward</p>
                  </div>
                  <span className={`text-xs font-bold px-2.5 py-1 rounded-full uppercase tracking-wider ${
                    isOccupied ? 'bg-indigo-100 text-indigo-800' : 'bg-green-100 text-green-800'
                  }`}>
                    {isOccupied ? 'Occupied' : 'Vacant'}
                  </span>
                </div>

                <div className="p-5 flex-1 flex flex-col justify-center min-h-[140px]">
                  {isOccupied && currentPatient ? (
                    <div className="text-center">
                      <div className="h-14 w-14 bg-indigo-100 text-indigo-700 rounded-full flex items-center justify-center mx-auto mb-3 font-bold text-xl shadow-sm border border-indigo-200">
                        {currentPatient.fullName.charAt(0)}
                      </div>
                      <h4 className="font-bold text-slate-800 text-lg">{currentPatient.fullName}</h4>
                      <p className="text-sm text-slate-500 mt-1">Admitted Inpatient</p>
                    </div>
                  ) : (
                    <div className="space-y-3">
                      <label className="text-sm font-medium text-slate-700">Admit Patient to Bed</label>
                      <select 
                        className="w-full form-input"
                        value={selectedPatientId[room.id] || ''}
                        onChange={(e) => setSelectedPatientId(prev => ({ ...prev, [room.id]: e.target.value }))}
                      >
                        <option value="">-- Select Patient --</option>
                        {unassignedPatients.map(p => (
                          <option key={p.id} value={p.id}>{p.fullName}</option>
                        ))}
                      </select>
                    </div>
                  )}
                </div>

                <div className="p-4 bg-slate-50 border-t border-slate-200 flex space-x-2">
                  {isOccupied && currentPatient ? (
                    <button 
                      onClick={() => handleUnassign(currentPatient.id)}
                      className="flex-1 btn-secondary text-red-600 border-red-200 hover:bg-red-50 flex items-center justify-center"
                    >
                      <UserMinus className="w-4 h-4 mr-2" /> Discharge
                    </button>
                  ) : (
                    <button 
                      onClick={() => handleAssign(room.id)}
                      disabled={!selectedPatientId[room.id]}
                      className="flex-1 btn-primary bg-green-600 hover:bg-green-700 flex items-center justify-center disabled:opacity-50 disabled:cursor-not-allowed border-none"
                    >
                      <UserPlus className="w-4 h-4 mr-2" /> Assign Bed
                    </button>
                  )}
                </div>
              </div>
            );
          })
        )}
      </div>
    </div>
  );
};

export default InpatientSection;
