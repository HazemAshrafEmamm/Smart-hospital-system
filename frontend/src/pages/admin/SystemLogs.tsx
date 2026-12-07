import React from 'react';
import { FileText, AlertTriangle, Info, CheckCircle } from 'lucide-react';

const mockLogs = [
  { id: 1, type: 'info', message: 'System backup completed successfully.', timestamp: new Date(Date.now() - 1000 * 60 * 5) },
  { id: 2, type: 'warning', message: 'High CPU usage detected on Node 3.', timestamp: new Date(Date.now() - 1000 * 60 * 45) },
  { id: 3, type: 'info', message: 'New user "Dr. Layla Mostafa" registered.', timestamp: new Date(Date.now() - 1000 * 60 * 120) },
  { id: 4, type: 'error', message: 'Failed to synchronize with central HL7 server.', timestamp: new Date(Date.now() - 1000 * 60 * 60 * 3) },
  { id: 5, type: 'info', message: 'Database schema migrated to v1.2.', timestamp: new Date(Date.now() - 1000 * 60 * 60 * 24) },
];

const SystemLogs = () => {
  return (
    <div className="p-8 max-w-7xl mx-auto">
      <div className="flex justify-between items-center mb-8">
        <div>
          <h1 className="text-2xl font-bold text-slate-800 flex items-center">
            <FileText className="w-6 h-6 mr-3 text-indigo-600" />
            System Logs
          </h1>
          <p className="text-slate-500 mt-1">Audit trails and system health events</p>
        </div>
        <button className="bg-white border border-slate-200 hover:bg-slate-50 text-slate-700 px-4 py-2 rounded-lg text-sm font-medium transition-colors shadow-sm">
          Export to CSV
        </button>
      </div>

      <div className="bg-white rounded-xl shadow-sm border border-slate-200 overflow-hidden">
        <div className="overflow-x-auto">
          <table className="w-full text-left text-sm">
            <thead className="bg-slate-50 text-slate-600 font-semibold border-b border-slate-200">
              <tr>
                <th className="px-6 py-4">Level</th>
                <th className="px-6 py-4">Event Message</th>
                <th className="px-6 py-4 text-right">Timestamp</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100">
              {mockLogs.map((log) => (
                <tr key={log.id} className="hover:bg-slate-50 transition-colors">
                  <td className="px-6 py-4">
                    {log.type === 'info' && <span className="inline-flex items-center text-blue-600 bg-blue-50 px-2 py-1 rounded text-xs font-medium"><Info className="w-3 h-3 mr-1"/> INFO</span>}
                    {log.type === 'warning' && <span className="inline-flex items-center text-amber-600 bg-amber-50 px-2 py-1 rounded text-xs font-medium"><AlertTriangle className="w-3 h-3 mr-1"/> WARN</span>}
                    {log.type === 'error' && <span className="inline-flex items-center text-rose-600 bg-rose-50 px-2 py-1 rounded text-xs font-medium"><AlertTriangle className="w-3 h-3 mr-1"/> ERROR</span>}
                  </td>
                  <td className="px-6 py-4 font-medium text-slate-700">
                    {log.message}
                  </td>
                  <td className="px-6 py-4 text-right text-slate-500 whitespace-nowrap">
                    {log.timestamp.toLocaleString('en-US', { month: 'short', day: '2-digit', hour: '2-digit', minute: '2-digit' })}
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </div>
    </div>
  );
};

export default SystemLogs;
