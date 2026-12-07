import { useEffect, useState } from 'react';
import { Activity, Heart, Wind, Thermometer, Droplet, AlertTriangle, Wifi, WifiOff } from 'lucide-react';
import { useVitals } from '../../hooks/useVitals';
import axiosInstance from '../../api/axiosInstance';

// Dynamic ECG Wave Component for Doctor/Nurse Dashboard
const EcgMonitorView = ({ pattern, isOffline, isCritical }: { pattern: string; isOffline?: boolean; isCritical?: boolean }) => {
  let color = 'text-emerald-400 stroke-emerald-400';
  let speed = '2s';

  if (isOffline) {
    color = 'text-slate-600 stroke-slate-600';
    return (
      <div className="w-full h-24 bg-slate-950/80 rounded-xl flex items-center justify-center border border-slate-800 relative overflow-hidden">
        <div className="w-full h-[1px] bg-slate-700"></div>
        <span className="absolute text-[11px] font-mono font-bold text-amber-500 bg-amber-950/40 px-2 py-0.5 rounded border border-amber-800/50">
          LEADS OFF / OFFLINE
        </span>
      </div>
    );
  }

  if (isCritical) {
    color = 'text-red-500 stroke-red-500';
    speed = '1s';
  } else if (pattern.includes('Brady')) {
    color = 'text-cyan-400 stroke-cyan-400';
    speed = '3s';
  }

  return (
    <div className="w-full h-24 bg-slate-950/80 rounded-xl flex items-center justify-center border border-slate-800 relative overflow-hidden">
      {/* Background medical grid */}
      <div 
        className="absolute inset-0 opacity-15"
        style={{
          backgroundImage: 'radial-gradient(circle, #38bdf8 1px, transparent 1px)',
          backgroundSize: '16px 16px'
        }}
      />
      
      {/* High-fidelity QRS complex animation */}
      <svg className={`w-full h-14 ${color}`} viewBox="0 0 600 100" preserveAspectRatio="none">
        <path 
          d="M0,50 L80,50 L95,45 L105,52 L115,50 L130,50 L140,20 L155,90 L170,35 L180,50 L200,50 L220,42 L240,50 L360,50 L375,45 L385,52 L395,50 L410,50 L420,20 L435,90 L450,35 L460,50 L480,50 L500,42 L520,50 L600,50" 
          fill="none" 
          strokeWidth="2.5"
          className="ecg-path"
        >
          <animate attributeName="stroke-dashoffset" from="1200" to="0" dur={speed} repeatCount="indefinite" />
        </path>
      </svg>
      <style>{`
        .ecg-path {
          stroke-dasharray: 1200;
          stroke-dashoffset: 1200;
        }
      `}</style>
      <div className="absolute top-2 right-2 flex items-center space-x-1">
        <span className="w-2 h-2 rounded-full bg-emerald-400 animate-ping"></span>
        <span className="text-[10px] font-mono text-slate-400">{pattern}</span>
      </div>
    </div>
  );
};

interface PatientRoom {
  id: number;
  roomNumber: string;
  fullName: string;
}

const VitalsDashboard = () => {
  const { vitalsData, connectionState } = useVitals();
  const [inpatients, setInpatients] = useState<PatientRoom[]>([]);

  useEffect(() => {
    // Fetch inpatients to know who is in which room
    const fetchInpatients = async () => {
      try {
        const res = await axiosInstance.get('/Medical/patients/inpatients');
        setInpatients(res.data);
      } catch (err) {
        console.error("Failed to load inpatients", err);
      }
    };
    fetchInpatients();
  }, []);

  return (
    <div className="space-y-6">
      {/* Header */}
      <div className="flex flex-wrap justify-between items-center gap-4">
        <div>
          <h2 className="text-2xl font-bold text-slate-800 flex items-center gap-3">
            <span>Live Central ICU Telemetry</span>
            <span className="px-2.5 py-0.5 rounded-full text-xs font-bold bg-emerald-100 text-emerald-800 border border-emerald-300">
              MQTT + SignalR
            </span>
          </h2>
          <p className="text-slate-500">Real-time telemetry stream from ESP32 IoT patient monitoring units.</p>
        </div>
        <div className="flex items-center space-x-3 bg-white px-4 py-2 rounded-2xl shadow-sm border border-slate-200">
          <span className="text-xs text-slate-500 font-medium uppercase tracking-wider">Broker / SignalR:</span>
          <span className={`px-3 py-1 rounded-full text-xs font-bold flex items-center space-x-1.5 ${
            connectionState === 'Connected' ? 'bg-emerald-100 text-emerald-700' : 'bg-red-100 text-red-700'
          }`}>
            <span className={`w-2 h-2 rounded-full ${connectionState === 'Connected' ? 'bg-emerald-500' : 'bg-red-500'}`}></span>
            <span>{connectionState}</span>
          </span>
        </div>
      </div>

      {/* Grid of Patient Cards */}
      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
        {inpatients.map((patient) => {
          // Find matching vitals data for this room or patient ID
          const data = vitalsData[patient.roomNumber] || vitalsData[String(patient.id)] || vitalsData['1'];
          const isOffline = !data || data.isOffline;
          const isCritical = !!data?.isCritical;

          return (
            <div 
              key={patient.id} 
              className={`rounded-3xl bg-slate-900 text-white border transition-all duration-300 shadow-xl overflow-hidden ${
                isCritical 
                  ? 'border-red-500/80 shadow-[0_0_30px_rgba(239,68,68,0.25)]' 
                  : 'border-slate-800 hover:border-slate-700'
              }`}
            >
              {/* Card Header */}
              <div className="p-4 bg-slate-950/60 border-b border-slate-800 flex justify-between items-center">
                <div>
                  <h3 className="font-bold text-lg text-white">{patient.fullName}</h3>
                  <div className="flex items-center space-x-2 text-xs text-slate-400 mt-0.5">
                    <span className="font-mono text-emerald-400 font-bold">Room {patient.roomNumber}</span>
                    <span>•</span>
                    <span>Patient #{patient.id}</span>
                  </div>
                </div>

                {isOffline ? (
                  <span className="px-2.5 py-1 rounded-full text-xs font-bold bg-slate-800 text-slate-400 border border-slate-700 flex items-center space-x-1">
                    <WifiOff className="w-3.5 h-3.5" />
                    <span>OFFLINE</span>
                  </span>
                ) : isCritical ? (
                  <span className="px-2.5 py-1 rounded-full text-xs font-bold bg-red-500/20 text-red-400 border border-red-500/40 flex items-center space-x-1 animate-pulse">
                    <AlertTriangle className="w-3.5 h-3.5 text-red-400" />
                    <span>CRITICAL</span>
                  </span>
                ) : (
                  <span className="px-2.5 py-1 rounded-full text-xs font-bold bg-emerald-500/10 text-emerald-400 border border-emerald-500/20 flex items-center space-x-1">
                    <Wifi className="w-3.5 h-3.5 text-emerald-400" />
                    <span>LIVE</span>
                  </span>
                )}
              </div>
              
              {/* Card Body */}
              <div className="p-5 space-y-5">
                {/* ECG Trace View */}
                <EcgMonitorView 
                  pattern={data?.ecgPattern || 'Normal'} 
                  isOffline={isOffline} 
                  isCritical={isCritical} 
                />

                {/* 4 Vitals Grid */}
                <div className="grid grid-cols-2 gap-3">
                  
                  {/* Heart Rate */}
                  <div className="p-3 rounded-2xl bg-slate-950/60 border border-slate-800/80">
                    <div className="flex justify-between items-center text-emerald-400 mb-1">
                      <span className="text-[11px] font-bold tracking-wider">HEART RATE</span>
                      <Heart className={`w-4 h-4 ${isOffline ? 'text-slate-600' : 'animate-pulse'}`} />
                    </div>
                    <div className="flex items-baseline space-x-1">
                      <span className="text-3xl font-black font-mono text-white">
                        {isOffline ? '--' : (data?.heartRate || '--')}
                      </span>
                      <span className="text-xs text-slate-500 font-mono">bpm</span>
                    </div>
                  </div>

                  {/* SpO2 */}
                  <div className="p-3 rounded-2xl bg-slate-950/60 border border-slate-800/80">
                    <div className="flex justify-between items-center text-cyan-400 mb-1">
                      <span className="text-[11px] font-bold tracking-wider">SpO2</span>
                      <Wind className="w-4 h-4" />
                    </div>
                    <div className="flex items-baseline space-x-1">
                      <span className="text-3xl font-black font-mono text-cyan-400">
                        {isOffline ? '--' : (data?.spO2 || '--')}
                      </span>
                      <span className="text-xs text-slate-500 font-mono">%</span>
                    </div>
                  </div>

                  {/* Temperature */}
                  <div className="p-3 rounded-2xl bg-slate-950/60 border border-slate-800/80">
                    <div className="flex justify-between items-center text-amber-400 mb-1">
                      <span className="text-[11px] font-bold tracking-wider">TEMPERATURE</span>
                      <Thermometer className="w-4 h-4" />
                    </div>
                    <div className="flex items-baseline space-x-1">
                      <span className="text-2xl font-black font-mono text-amber-400">
                        {isOffline ? '--' : (data?.temperature ? data.temperature.toFixed(1) : '--')}
                      </span>
                      <span className="text-xs text-slate-500 font-mono">°C</span>
                    </div>
                  </div>

                  {/* Glucose */}
                  <div className="p-3 rounded-2xl bg-slate-950/60 border border-slate-800/80">
                    <div className="flex justify-between items-center text-pink-400 mb-1">
                      <span className="text-[11px] font-bold tracking-wider">GLUCOSE</span>
                      <Droplet className="w-4 h-4" />
                    </div>
                    <div className="flex items-baseline space-x-1">
                      <span className="text-2xl font-black font-mono text-pink-400">
                        {isOffline ? '--' : (data?.glucose ? Math.round(data.glucose) : '--')}
                      </span>
                      <span className="text-xs text-slate-500 font-mono">mg/dL</span>
                    </div>
                  </div>

                </div>

                {/* Status Bar */}
                <div className="pt-3 border-t border-slate-800/80 flex justify-between items-center text-xs">
                  <span className="text-slate-400">Rhythm Assessment:</span>
                  <span className={`font-mono font-bold ${
                    isOffline ? 'text-slate-500' :
                    isCritical ? 'text-red-400' : 'text-emerald-400'
                  }`}>
                    {isOffline ? 'Awaiting Sensor Telemetry...' : (data?.ecgPattern || 'Normal Sinus Rhythm')}
                  </span>
                </div>
              </div>
            </div>
          );
        })}

        {inpatients.length === 0 && (
          <div className="col-span-full card p-12 text-center text-slate-500 bg-white">
            <Activity className="w-12 h-12 text-slate-300 mx-auto mb-4" />
            <p>No patients are currently admitted to rooms.</p>
          </div>
        )}
      </div>
    </div>
  );
};

export default VitalsDashboard;
