import { useEffect, useState } from 'react';
import { Activity, Heart, Wind, Thermometer, Droplet, AlertTriangle, Wifi, WifiOff } from 'lucide-react';
import { useVitals } from '../../hooks/useVitals';
import axiosInstance from '../../api/axiosInstance';

interface PatientRoom {
  id: number;
  roomNumber: string;
  fullName: string;
}

const VitalsDashboard = () => {
  const { vitalsData, connectionState } = useVitals();
  const [inpatients, setInpatients] = useState<PatientRoom[]>([]);

  useEffect(() => {
    const fetchInpatients = async () => {
      try {
        const res = await axiosInstance.get('/Medical/patients/inpatients');
        setInpatients(res.data);
      } catch (err) {
        console.error('Failed to load inpatients', err);
      }
    };
    fetchInpatients();
  }, []);

  return (
    <div className="space-y-6">
      {/* Header */}
      <div className="flex flex-wrap justify-between items-center gap-4">
        <div>
          <h2 className="text-2xl font-bold text-slate-800 flex items-center gap-3 [text-wrap:balance]">
            <span>Live Central ICU Telemetry</span>
            <span className="px-2.5 py-0.5 rounded-full text-xs font-bold bg-indigo-50 text-indigo-700 border border-indigo-200">
              Real-Time Stream
            </span>
          </h2>
          <p className="text-slate-500">Live bedside vital sign monitoring across admitted inpatient rooms.</p>
        </div>
        <div className="flex items-center space-x-3 bg-white px-4 py-2 rounded-2xl shadow-sm border border-slate-200">
          <span className="text-xs text-slate-500 font-medium uppercase tracking-wider">Live Stream:</span>
          <span className={`px-3 py-1 rounded-full text-xs font-bold flex items-center space-x-1.5 ${
            connectionState === 'Connected' ? 'bg-emerald-100 text-emerald-700' : 'bg-red-100 text-red-700'
          }`}>
            <span className={`w-2 h-2 rounded-full ${connectionState === 'Connected' ? 'bg-emerald-500' : 'bg-red-500'}`} />
            <span>{connectionState}</span>
          </span>
        </div>
      </div>

      {/* Grid of Patient Cards */}
      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
        {inpatients.map((patient) => {
          const data = vitalsData[patient.roomNumber] || vitalsData[String(patient.id)] || vitalsData['1'];
          const isOffline = !data || data.isOffline;
          const isCritical = !!data?.isCritical;

          return (
            <article
              key={patient.id}
              className={`rounded-2xl bg-white text-slate-800 border transition-all duration-200 shadow-sm overflow-hidden ${
                isCritical
                  ? 'border-red-400 ring-2 ring-red-100'
                  : 'border-slate-200 hover:border-indigo-300'
              }`}
            >
              {/* Card Header */}
              <header className="p-4 bg-slate-50/80 border-b border-slate-200/80 flex justify-between items-center">
                <div>
                  <h3 className="font-bold text-lg text-slate-900">{patient.fullName}</h3>
                  <div className="flex items-center space-x-2 text-xs text-slate-500 mt-0.5">
                    <span className="font-mono text-indigo-600 font-bold">Room {patient.roomNumber}</span>
                    <span>•</span>
                    <span>Patient #{patient.id}</span>
                  </div>
                </div>

                {isOffline ? (
                  <span className="px-2.5 py-1 rounded-full text-xs font-semibold bg-slate-100 text-slate-500 border border-slate-200 flex items-center space-x-1">
                    <WifiOff className="w-3.5 h-3.5" aria-hidden="true" />
                    <span>OFFLINE</span>
                  </span>
                ) : isCritical ? (
                  <span className="px-2.5 py-1 rounded-full text-xs font-bold bg-red-50 text-red-600 border border-red-200 flex items-center space-x-1 animate-pulse">
                    <AlertTriangle className="w-3.5 h-3.5 text-red-600" aria-hidden="true" />
                    <span>CRITICAL</span>
                  </span>
                ) : (
                  <span className="px-2.5 py-1 rounded-full text-xs font-bold bg-emerald-50 text-emerald-700 border border-emerald-200 flex items-center space-x-1">
                    <Wifi className="w-3.5 h-3.5 text-emerald-600" aria-hidden="true" />
                    <span>LIVE</span>
                  </span>
                )}
              </header>

              {/* 4 Vitals Grid */}
              <div className="p-5 grid grid-cols-2 gap-3">
                {/* Heart Rate */}
                <div className="p-3.5 rounded-xl bg-emerald-50/50 border border-emerald-100">
                  <div className="flex justify-between items-center text-emerald-700 mb-1">
                    <span className="text-[11px] font-bold tracking-wider">HEART RATE</span>
                    <Heart className={`w-4 h-4 ${isOffline ? 'text-slate-400' : 'text-emerald-600 animate-pulse'}`} aria-hidden="true" />
                  </div>
                  <div className="flex items-baseline space-x-1">
                    <span className={`text-3xl font-extrabold font-mono tabular-nums ${isOffline ? 'text-slate-300' : 'text-slate-900'}`}>
                      {isOffline ? '--' : (data?.heartRate || '--')}
                    </span>
                    <span className="text-xs text-slate-500 font-medium">bpm</span>
                  </div>
                </div>

                {/* SpO2 */}
                <div className="p-3.5 rounded-xl bg-sky-50/50 border border-sky-100">
                  <div className="flex justify-between items-center text-sky-700 mb-1">
                    <span className="text-[11px] font-bold tracking-wider">SpO2</span>
                    <Wind className={`w-4 h-4 ${isOffline ? 'text-slate-400' : 'text-sky-600'}`} aria-hidden="true" />
                  </div>
                  <div className="flex items-baseline space-x-1">
                    <span className={`text-3xl font-extrabold font-mono tabular-nums ${isOffline ? 'text-slate-300' : 'text-slate-900'}`}>
                      {isOffline ? '--' : (data?.spO2 || '--')}
                    </span>
                    <span className="text-xs text-slate-500 font-medium">%</span>
                  </div>
                </div>

                {/* Temperature */}
                <div className="p-3.5 rounded-xl bg-amber-50/50 border border-amber-100">
                  <div className="flex justify-between items-center text-amber-700 mb-1">
                    <span className="text-[11px] font-bold tracking-wider">TEMP</span>
                    <Thermometer className={`w-4 h-4 ${isOffline ? 'text-slate-400' : 'text-amber-600'}`} aria-hidden="true" />
                  </div>
                  <div className="flex items-baseline space-x-1">
                    <span className={`text-2xl font-extrabold font-mono tabular-nums ${isOffline ? 'text-slate-300' : 'text-slate-900'}`}>
                      {isOffline ? '--' : (data?.temperature ? data.temperature.toFixed(1) : '--')}
                    </span>
                    <span className="text-xs text-slate-500 font-medium">°C</span>
                  </div>
                </div>

                {/* Glucose */}
                <div className="p-3.5 rounded-xl bg-rose-50/50 border border-rose-100">
                  <div className="flex justify-between items-center text-rose-700 mb-1">
                    <span className="text-[11px] font-bold tracking-wider">GLUCOSE</span>
                    <Droplet className={`w-4 h-4 ${isOffline ? 'text-slate-400' : 'text-rose-600'}`} aria-hidden="true" />
                  </div>
                  <div className="flex items-baseline space-x-1">
                    <span className={`text-2xl font-extrabold font-mono tabular-nums ${isOffline ? 'text-slate-300' : 'text-slate-900'}`}>
                      {isOffline ? '--' : (data?.glucose ? Math.round(data.glucose) : '--')}
                    </span>
                    <span className="text-xs text-slate-500 font-medium">mg/dL</span>
                  </div>
                </div>
              </div>

              {/* Status Footer */}
              <footer className="px-5 py-3 bg-slate-50/60 border-t border-slate-200/80 flex justify-between items-center text-xs">
                <span className="text-slate-500 font-medium">Telemetry Status:</span>
                <span className={`font-semibold ${
                  isOffline ? 'text-slate-400' : isCritical ? 'text-red-600' : 'text-emerald-600'
                }`}>
                  {isOffline ? 'Awaiting Sensor Telemetry...' : (isCritical ? 'Critical Alert' : 'Normal Vitals')}
                </span>
              </footer>
            </article>
          );
        })}

        {inpatients.length === 0 && (
          <div className="col-span-full card p-12 text-center text-slate-500 bg-white">
            <Activity className="w-12 h-12 text-slate-300 mx-auto mb-4" aria-hidden="true" />
            <p>No patients are currently admitted to rooms.</p>
          </div>
        )}
      </div>
    </div>
  );
};

export default VitalsDashboard;
