import React, { useEffect } from 'react';
import axiosInstance from '../../api/axiosInstance';
import { useSecurity } from '../../hooks/useSecurity';
import { Car, Fingerprint, ShieldAlert, CheckCircle, XCircle } from 'lucide-react';

const FacilityDashboard = () => {
  const { parkingSlots, setParkingSlots, attendanceLogs, setAttendanceLogs, ppeLogs, setPpeLogs, connectionState } = useSecurity();

  useEffect(() => {
    // Fetch initial data
    const fetchInitialData = async () => {
      try {
        const [parkingRes, attendanceRes, ppeRes] = await Promise.all([
          axiosInstance.get('/Security/parking'),
          axiosInstance.get('/Security/attendance'),
          axiosInstance.get('/Security/ppe')
        ]);
        setParkingSlots(parkingRes.data);
        setAttendanceLogs(attendanceRes.data);
        setPpeLogs(ppeRes.data);
      } catch (err) {
        console.error("Failed to load security initial data", err);
      }
    };
    fetchInitialData();
  }, []);

  return (
    <div className="space-y-8">
      <div className="flex justify-between items-center">
        <div>
          <h2 className="text-2xl font-bold text-slate-800">Facility & Security Dashboard</h2>
          <p className="text-slate-500">Real-time IoT monitoring for Parking, Attendance, and PPE.</p>
        </div>
        <div className="flex items-center space-x-2">
          <span className="text-sm text-slate-500 font-medium">IoT Stream:</span>
          <span className={`px-3 py-1 rounded-full text-xs font-bold ${
            connectionState === 'Connected' ? 'bg-green-100 text-green-700' : 'bg-red-100 text-red-700'
          }`}>
            {connectionState}
          </span>
        </div>
      </div>

      <div className="grid grid-cols-1 gap-6">
        {/* PPE LOGS */}
        <div className="card lg:col-span-1">
          <div className="p-4 border-b border-slate-200 flex items-center">
            <ShieldAlert className="w-5 h-5 mr-2 text-red-500"/>
            <h3 className="font-bold text-lg">PPE Detection</h3>
          </div>
          <div className="p-0 max-h-[400px] overflow-y-auto">
            <table className="w-full text-sm text-left text-slate-600">
              <thead className="text-xs text-slate-500 uppercase bg-slate-50 sticky top-0">
                <tr>
                  <th className="px-4 py-3">Status</th>
                  <th className="px-4 py-3">Location</th>
                  <th className="px-4 py-3">Time</th>
                </tr>
              </thead>
              <tbody>
                {ppeLogs.length === 0 ? (
                  <tr><td colSpan={3} className="px-4 py-4 text-center text-slate-500">No camera detections.</td></tr>
                ) : (
                  ppeLogs.map(log => (
                    <tr key={log.id} className="border-b last:border-0 hover:bg-slate-50 transition-colors">
                      <td className="px-4 py-3">
                        {log.maskDetected ? 
                          <span className="flex items-center text-green-600 font-medium"><CheckCircle className="w-4 h-4 mr-1"/> Mask</span> : 
                          <span className="flex items-center text-red-600 font-medium"><XCircle className="w-4 h-4 mr-1"/> No Mask</span>
                        }
                      </td>
                      <td className="px-4 py-3 whitespace-nowrap text-xs">{log.cameraLocation}</td>
                      <td className="px-4 py-3 whitespace-nowrap text-xs">
                        {new Date(log.detectedAt).toLocaleString('en-US', { hour: '2-digit', minute: '2-digit', hour12: false })}
                      </td>
                    </tr>
                  ))
                )}
              </tbody>
            </table>
          </div>
        </div>
      </div>
    </div>
  );
};

export default FacilityDashboard;
