import React from 'react';
import { Bell, X } from 'lucide-react';

interface NurseCall {
  roomNumber: string;
  patientName: string;
  time: string;
}

interface NurseCallToastProps {
  calls: NurseCall[];
  onDismiss: (index: number) => void;
}

const NurseCallToast: React.FC<NurseCallToastProps> = ({ calls, onDismiss }) => {
  if (calls.length === 0) return null;

  return (
    <div className="fixed bottom-6 right-6 z-[9990] flex flex-col space-y-3 pointer-events-none">
      {calls.map((call, idx) => (
        <div key={idx} className="bg-white border-l-4 border-red-500 rounded-lg shadow-2xl p-4 w-80 pointer-events-auto flex items-start justify-between animate-slide-in-right">
          <div className="flex items-start">
            <div className="p-2 bg-red-100 text-red-600 rounded-full mr-3 animate-pulse">
              <Bell className="w-6 h-6" />
            </div>
            <div>
              <h4 className="font-bold text-slate-800 flex items-center">
                Nurse Call
              </h4>
              <p className="text-sm text-slate-600 mt-1">
                Room <span className="font-bold">{call.roomNumber}</span>
              </p>
              <p className="text-xs text-slate-400 mt-1">{call.patientName} • {call.time}</p>
            </div>
          </div>
          <button 
            onClick={() => onDismiss(idx)}
            className="text-slate-400 hover:text-slate-600 p-1"
          >
            <X className="w-5 h-5" />
          </button>
        </div>
      ))}
    </div>
  );
};

export default NurseCallToast;
