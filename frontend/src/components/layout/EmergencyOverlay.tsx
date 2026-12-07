import React from 'react';
import { AlertTriangle } from 'lucide-react';

interface EmergencyOverlayProps {
  active: boolean;
}

const EmergencyOverlay: React.FC<EmergencyOverlayProps> = ({ active }) => {
  if (!active) return null;

  return (
    <div className="fixed inset-0 z-[9999] bg-red-600 bg-opacity-90 flex items-center justify-center animate-pulse pointer-events-none">
      <div className="text-center text-white p-12 bg-red-800 rounded-3xl shadow-2xl border-4 border-red-500 pointer-events-auto">
        <AlertTriangle className="w-32 h-32 mx-auto mb-6 text-yellow-300 animate-bounce" />
        <h1 className="text-6xl font-black mb-4 uppercase tracking-widest text-white drop-shadow-lg">
          FIRE ALARM
        </h1>
        <p className="text-2xl font-bold uppercase tracking-widest text-red-200">
          Evacuate the building immediately
        </p>
      </div>
    </div>
  );
};

export default EmergencyOverlay;
