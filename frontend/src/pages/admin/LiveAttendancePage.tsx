import React, { useEffect, useState } from 'react';
import axiosInstance from '../../api/axiosInstance';
import { useSecurity } from '../../hooks/useSecurity';
import { Fingerprint, Download, Calendar as CalendarIcon } from 'lucide-react';

const LiveAttendancePage = () => {
  const { attendanceLogs, setAttendanceLogs, connectionState } = useSecurity();
  const [selectedDate, setSelectedDate] = useState<string>(new Date().toISOString().split('T')[0]);
  const [users, setUsers] = useState<any[]>([]);
  const [showManualModal, setShowManualModal] = useState(false);
  const [selectedUserId, setSelectedUserId] = useState<string>("");
  const [isSubmitting, setIsSubmitting] = useState(false);

  useEffect(() => {
    const fetchInitialData = async () => {
      try {
        const attendanceRes = await axiosInstance.get(`/Security/attendance?date=${selectedDate}`);
        setAttendanceLogs(attendanceRes.data);
      } catch (err) {
        console.error("Failed to load attendance initial data", err);
      }
    };
    fetchInitialData();
  }, [selectedDate]);

  useEffect(() => {
    const fetchUsers = async () => {
      try {
        const res = await axiosInstance.get('/Admin/users');
        setUsers(res.data);
      } catch (err) {
        console.error("Failed to load users", err);
      }
    };
    fetchUsers();
  }, []);

  const handleManualSubmit = async () => {
    if (!selectedUserId) return;
    setIsSubmitting(true);
    try {
      await axiosInstance.post('/Security/attendance/manual', { userId: parseInt(selectedUserId) });
      setShowManualModal(false);
      setSelectedUserId("");
      // Real-time update via SignalR will handle the UI refresh, 
      // but if the date is not today we might need to re-fetch if we wanted.
      // But typically this is used for today.
    } catch (err) {
      console.error("Failed to submit manual attendance", err);
    } finally {
      setIsSubmitting(false);
    }
  };

  const exportToCSV = () => {
    if (attendanceLogs.length === 0) return;

    const headers = ['Staff Name', 'Role', 'Method', 'Date', 'Check In', 'Check Out'];
    const csvRows = [headers.join(',')];

    attendanceLogs.forEach(log => {
      const checkInDate = new Date(log.checkIn.endsWith('Z') ? log.checkIn : log.checkIn + 'Z');
      const checkOutDate = log.checkOut ? new Date(log.checkOut.endsWith('Z') ? log.checkOut : log.checkOut + 'Z') : null;
      
      const dateStr = checkInDate.toLocaleDateString('en-GB');
      const timeInStr = checkInDate.toLocaleTimeString('en-US', { hour: '2-digit', minute: '2-digit', hour12: true });
      const timeOutStr = checkOutDate ? checkOutDate.toLocaleTimeString('en-US', { hour: '2-digit', minute: '2-digit', hour12: true }) : 'Active';

      const row = [
        `"${log.fullName}"`,
        `"${log.role}"`,
        `"${log.method}"`,
        `"${dateStr}"`,
        `"${timeInStr}"`,
        `"${timeOutStr}"`
      ];
      csvRows.push(row.join(','));
    });

    const csvData = csvRows.join('\n');
    const blob = new Blob([csvData], { type: 'text/csv;charset=utf-8;' });
    const url = URL.createObjectURL(blob);
    const link = document.createElement('a');
    link.href = url;
    link.setAttribute('download', `Attendance_${selectedDate}.csv`);
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);
  };

  return (
    <div className="space-y-8">
      <div className="flex justify-between items-center">
        <div>
          <h2 className="text-2xl font-bold text-slate-800">Live Attendance</h2>
          <p className="text-slate-500">Real-time IoT monitoring for Staff Attendance.</p>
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

      <div className="card">
        <div className="p-4 border-b border-slate-200 flex flex-wrap items-center justify-between gap-4">
          <div className="flex items-center">
            <Fingerprint className="w-5 h-5 mr-2 text-blue-500"/>
            <h3 className="font-bold text-lg">
              {selectedDate === new Date().toISOString().split('T')[0] ? "Today's Logs" : "Historical Logs"}
            </h3>
          </div>
          <div className="flex flex-wrap items-center gap-4">
            <div className="flex items-center bg-slate-50 border border-slate-200 rounded-lg px-3 py-1.5 focus-within:ring-2 focus-within:ring-indigo-500 focus-within:border-transparent transition-all">
              <CalendarIcon className="w-4 h-4 text-slate-400 mr-2" />
              <input 
                type="date" 
                value={selectedDate}
                onChange={(e) => setSelectedDate(e.target.value)}
                className="bg-transparent border-none focus:ring-0 text-sm font-medium text-slate-700 w-full"
              />
            </div>
            <button 
              onClick={() => setShowManualModal(true)}
              className="flex items-center justify-center bg-green-50 text-green-700 hover:bg-green-100 px-4 py-2 rounded-lg text-sm font-bold transition-colors"
            >
              Manual Entry
            </button>
            <button 
              onClick={exportToCSV}
              disabled={attendanceLogs.length === 0}
              className="flex items-center justify-center bg-indigo-50 text-indigo-600 hover:bg-indigo-100 px-4 py-2 rounded-lg text-sm font-bold transition-colors disabled:opacity-50 disabled:cursor-not-allowed"
            >
              <Download className="w-4 h-4 mr-2" />
              Export CSV
            </button>
          </div>
        </div>
        <div className="p-0 overflow-x-auto">
          <table className="w-full text-sm text-left text-slate-600">
            <thead className="text-xs text-slate-500 uppercase bg-slate-50">
              <tr>
                <th className="px-6 py-4">Staff</th>
                <th className="px-6 py-4">Role</th>
                <th className="px-6 py-4">Date</th>
                <th className="px-6 py-4">Check In</th>
                <th className="px-6 py-4">Check Out</th>
                <th className="px-6 py-4">Duration</th>
              </tr>
            </thead>
            <tbody>
              {attendanceLogs.length === 0 ? (
                <tr><td colSpan={6} className="px-6 py-8 text-center text-slate-500">No logs for this date.</td></tr>
              ) : (
                attendanceLogs.map(log => {
                  const checkInDate = new Date(log.checkIn.endsWith('Z') ? log.checkIn : log.checkIn + 'Z');
                  const checkOutDate = log.checkOut ? new Date(log.checkOut.endsWith('Z') ? log.checkOut : log.checkOut + 'Z') : null;
                  
                  let durationStr = "Active";
                  if (checkOutDate) {
                    const diffMs = checkOutDate.getTime() - checkInDate.getTime();
                    const diffHrs = Math.floor(diffMs / (1000 * 60 * 60));
                    const diffMins = Math.floor((diffMs % (1000 * 60 * 60)) / (1000 * 60));
                    durationStr = `${diffHrs}h ${diffMins}m`;
                  }

                  return (
                  <tr key={log.id} className="border-b last:border-0 hover:bg-slate-50 transition-colors">
                    <td className="px-6 py-4">
                      <div className="font-medium text-slate-800 text-base">{log.fullName}</div>
                      <div className="text-xs text-slate-400 mt-1">{log.method}</div>
                    </td>
                    <td className="px-6 py-4 whitespace-nowrap text-sm font-medium text-slate-600">
                      {log.role}
                    </td>
                    <td className="px-6 py-4 whitespace-nowrap text-sm font-medium text-slate-500">
                      {checkInDate.toLocaleDateString('en-GB')}
                    </td>
                    <td className="px-6 py-4 whitespace-nowrap">
                      <span className="bg-green-100 text-green-700 px-3 py-1.5 rounded-md font-bold text-sm inline-flex items-center">
                        {checkInDate.toLocaleTimeString('en-US', { hour: '2-digit', minute: '2-digit', hour12: true })}
                      </span>
                    </td>
                    <td className="px-6 py-4 whitespace-nowrap">
                      {checkOutDate ? (
                        <span className="bg-red-100 text-red-700 px-3 py-1.5 rounded-md font-bold text-sm inline-flex items-center">
                          {checkOutDate.toLocaleTimeString('en-US', { hour: '2-digit', minute: '2-digit', hour12: true })}
                        </span>
                      ) : (
                        <span className="text-slate-400 bg-slate-100 px-3 py-1.5 rounded-full text-xs uppercase font-bold tracking-wider inline-flex items-center">Active</span>
                      )}
                    </td>
                    <td className="px-6 py-4 whitespace-nowrap text-sm font-bold text-slate-700">
                      {durationStr}
                    </td>
                  </tr>
                )})
              )}
            </tbody>
          </table>
        </div>
      </div>

      {showManualModal && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/50 backdrop-blur-sm">
          <div className="bg-white rounded-xl shadow-xl w-full max-w-md overflow-hidden">
            <div className="p-6 border-b border-slate-100">
              <h3 className="text-xl font-bold text-slate-800">Manual Attendance Entry</h3>
              <p className="text-sm text-slate-500 mt-1">Register check-in/out for staff without RFID cards.</p>
            </div>
            <div className="p-6 space-y-4">
              <div>
                <label className="block text-sm font-medium text-slate-700 mb-1">Select Staff Member</label>
                <select 
                  value={selectedUserId}
                  onChange={(e) => setSelectedUserId(e.target.value)}
                  className="w-full bg-slate-50 border border-slate-200 rounded-lg px-4 py-2.5 focus:ring-2 focus:ring-indigo-500 focus:border-indigo-500"
                >
                  <option value="">-- Choose Staff --</option>
                  {users.map(u => (
                    <option key={u.id} value={u.id}>{u.fullName} ({u.role})</option>
                  ))}
                </select>
              </div>
            </div>
            <div className="p-6 bg-slate-50 flex justify-end space-x-3">
              <button 
                onClick={() => setShowManualModal(false)}
                className="px-4 py-2 text-sm font-medium text-slate-600 hover:text-slate-800"
              >
                Cancel
              </button>
              <button 
                onClick={handleManualSubmit}
                disabled={!selectedUserId || isSubmitting}
                className="px-4 py-2 bg-indigo-600 text-white text-sm font-medium rounded-lg hover:bg-indigo-700 disabled:opacity-50"
              >
                {isSubmitting ? 'Submitting...' : 'Register Attendance'}
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
};

export default LiveAttendancePage;
