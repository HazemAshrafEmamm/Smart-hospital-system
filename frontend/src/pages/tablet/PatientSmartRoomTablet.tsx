import { useState, useEffect, useRef } from 'react';
import { 
  Heart, 
  Wind, 
  Thermometer, 
  Droplet, 
  Activity, 
  Maximize2, 
  Minimize2, 
  Volume2, 
  VolumeX, 
  Lightbulb, 
  Bell, 
  CheckCircle, 
  AlertTriangle,
  Wifi,
  WifiOff
} from 'lucide-react';
import { useAuth } from '../../hooks/useAuth';
import { useVitals } from '../../hooks/useVitals';

const PatientSmartRoomTablet = () => {
  const { user } = useAuth();
  const { vitalsData, latestEcg, connectionState } = useVitals();

  // Smart Room Controls State
  const [lightOn, setLightOn] = useState(false);
  const [nurseCallActive, setNurseCallActive] = useState(false);
  const [loadingAction, setLoadingAction] = useState(false);

  // Monitor State
  const [isFullscreen, setIsFullscreen] = useState(false);
  const [isMuted, setIsMuted] = useState(true); // muted by default until user toggles (browser policy)
  const [patientId] = useState<number>(1); // Default patient bed 1
  const [currentTime, setCurrentTime] = useState(new Date());

  // Web Audio Context Reference
  const audioCtxRef = useRef<AudioContext | null>(null);

  // Canvas Reference for ECG Waveform
  const canvasRef = useRef<HTMLCanvasElement | null>(null);
  const ecgQueueRef = useRef<number[]>([]);
  const sweepXRef = useRef<number>(0);
  const prevYRef = useRef<number | null>(null);

  // Get current patient vitals
  const currentVitals = vitalsData[patientId] || vitalsData['101'] || vitalsData['1'];
  const currentEcg = latestEcg[patientId] || latestEcg[1];

  // Clock
  useEffect(() => {
    const timer = setInterval(() => setCurrentTime(new Date()), 1000);
    return () => clearInterval(timer);
  }, []);

  // Web Audio initialization
  const initAudio = () => {
    if (!audioCtxRef.current) {
      const AudioCtxClass = window.AudioContext || (window as any).webkitAudioContext;
      if (AudioCtxClass) {
        audioCtxRef.current = new AudioCtxClass();
      }
    }
    if (audioCtxRef.current && audioCtxRef.current.state === 'suspended') {
      audioCtxRef.current.resume();
    }
  };

  // Sound generator: Pulse Beep
  const playPulseBeep = () => {
    if (isMuted || !audioCtxRef.current) return;
    try {
      const ctx = audioCtxRef.current;
      const osc = ctx.createOscillator();
      const gain = ctx.createGain();

      osc.type = 'sine';
      osc.frequency.setValueAtTime(880, ctx.currentTime); // 880 Hz standard medical pitch

      gain.gain.setValueAtTime(0.08, ctx.currentTime);
      gain.gain.exponentialRampToValueAtTime(0.001, ctx.currentTime + 0.08);

      osc.connect(gain);
      gain.connect(ctx.destination);

      osc.start();
      osc.stop(ctx.currentTime + 0.09);
    } catch (e) {
      // Audio play blocked or error
    }
  };

  // Sound generator: Critical Alarm Buzzer
  const playAlarmBuzzer = () => {
    if (isMuted || !audioCtxRef.current) return;
    try {
      const ctx = audioCtxRef.current;
      const osc = ctx.createOscillator();
      const gain = ctx.createGain();

      osc.type = 'triangle';
      osc.frequency.setValueAtTime(950, ctx.currentTime);
      osc.frequency.setValueAtTime(700, ctx.currentTime + 0.1);

      gain.gain.setValueAtTime(0.12, ctx.currentTime);
      gain.gain.exponentialRampToValueAtTime(0.001, ctx.currentTime + 0.22);

      osc.connect(gain);
      gain.connect(ctx.destination);

      osc.start();
      osc.stop(ctx.currentTime + 0.25);
    } catch (e) {
      // Audio play error
    }
  };

  // Trigger sounds on vitals changes
  const prevHrRef = useRef<number>(0);
  useEffect(() => {
    if (currentVitals && !currentVitals.isOffline) {
      if (currentVitals.isCritical) {
        playAlarmBuzzer();
      } else if (currentVitals.heartRate > 0 && currentVitals.heartRate !== prevHrRef.current) {
        playPulseBeep();
      }
      prevHrRef.current = currentVitals.heartRate;
    }
  }, [currentVitals?.heartRate, currentVitals?.isCritical, currentVitals?.isOffline]);

  // Queue incoming ECG samples
  useEffect(() => {
    if (currentEcg && Array.isArray(currentEcg.samples)) {
      ecgQueueRef.current.push(...currentEcg.samples);
      // Cap buffer size to avoid memory overflow
      if (ecgQueueRef.current.length > 500) {
        ecgQueueRef.current = ecgQueueRef.current.slice(-300);
      }
    }
  }, [currentEcg]);

  // Canvas Oscilloscope Sweep Animation Loop
  useEffect(() => {
    let animId: number;
    const canvas = canvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext('2d');
    if (!ctx) return;

    // Set canvas internal resolution to match display size
    const resizeCanvas = () => {
      if (canvas) {
        canvas.width = canvas.parentElement?.clientWidth || 800;
        canvas.height = canvas.parentElement?.clientHeight || 220;
      }
    };
    resizeCanvas();
    window.addEventListener('resize', resizeCanvas);

    const midY = canvas.height / 2;
    const speed = 2.5; // Sweep speed in pixels per frame
    const clearWidth = 25; // Gap ahead of the sweep line

    const render = () => {
      const isOffline = !currentVitals || currentVitals.isOffline || connectionState !== 'Connected';
      const width = canvas.width;
      const height = canvas.height;

      let x = sweepXRef.current;
      const nextX = x + speed;

      // 1. Clear ahead with trailing darkness
      ctx.fillStyle = '#050c14';
      ctx.fillRect(x, 0, clearWidth, height);

      // Draw faint background medical grid
      ctx.strokeStyle = '#0f2438';
      ctx.lineWidth = 0.5;
      for (let gridX = Math.floor(x); gridX <= x + clearWidth; gridX += 20) {
        ctx.beginPath();
        ctx.moveTo(gridX, 0);
        ctx.lineTo(gridX, height);
        ctx.stroke();
      }

      // 2. Determine target Y
      let targetY = midY;
      if (!isOffline && ecgQueueRef.current.length > 0) {
        const rawSample = ecgQueueRef.current.shift()!;
        // Standard AD8232 or raw sample scaling (usually centered around 1800 - 2048)
        const normalized = (rawSample - 2048) / 1000;
        targetY = midY - normalized * (height * 0.4);
        targetY = Math.max(10, Math.min(height - 10, targetY));
      } else if (!isOffline) {
        // Idle baseline slight micro-fluctuation
        targetY = midY + (Math.sin(Date.now() / 200) * 1.5);
      }

      // 3. Draw waveform segment
      const prevY = prevYRef.current ?? midY;
      ctx.beginPath();
      ctx.moveTo(x, prevY);
      ctx.lineTo(nextX, targetY);

      if (isOffline) {
        // Flatline color
        ctx.strokeStyle = '#64748b'; // slate grey
        ctx.lineWidth = 1.5;
        ctx.shadowBlur = 0;
      } else if (currentVitals?.isCritical) {
        // Critical rhythm color
        ctx.strokeStyle = '#ef4444'; // bright red
        ctx.lineWidth = 2.5;
        ctx.shadowColor = '#ef4444';
        ctx.shadowBlur = 8;
      } else {
        // Normal healthy phosphor green
        ctx.strokeStyle = '#22c55e'; // emerald green
        ctx.lineWidth = 2.5;
        ctx.shadowColor = '#22c55e';
        ctx.shadowBlur = 8;
      }

      ctx.stroke();

      // Draw glowing dot at leading tip
      ctx.beginPath();
      ctx.arc(nextX, targetY, isOffline ? 2 : 3, 0, Math.PI * 2);
      ctx.fillStyle = isOffline ? '#94a3b8' : (currentVitals?.isCritical ? '#fca5a5' : '#86efac');
      ctx.fill();

      prevYRef.current = targetY;
      sweepXRef.current = nextX;

      // Wrap around to start of canvas
      if (sweepXRef.current >= width) {
        sweepXRef.current = 0;
        prevYRef.current = null;
      }

      animId = requestAnimationFrame(render);
    };

    animId = requestAnimationFrame(render);

    return () => {
      cancelAnimationFrame(animId);
      window.removeEventListener('resize', resizeCanvas);
    };
  }, [currentVitals?.isOffline, currentVitals?.isCritical, connectionState]);

  // Fullscreen Handler
  const toggleFullscreen = () => {
    if (!document.fullscreenElement) {
      document.documentElement.requestFullscreen().catch(() => {});
      setIsFullscreen(true);
    } else {
      if (document.exitFullscreen) {
        document.exitFullscreen().catch(() => {});
      }
      setIsFullscreen(false);
    }
  };

  const toggleSound = () => {
    initAudio();
    setIsMuted(!isMuted);
  };

  const toggleLight = async () => {
    setLoadingAction(true);
    setLightOn(!lightOn);
    setTimeout(() => setLoadingAction(false), 300);
  };

  const toggleNurseCall = async () => {
    setLoadingAction(true);
    setNurseCallActive(!nurseCallActive);
    setTimeout(() => setLoadingAction(false), 300);
  };

  const isOffline = !currentVitals || currentVitals.isOffline || connectionState !== 'Connected';

  return (
    <div className="min-h-screen bg-[#030712] text-white p-4 md:p-6 font-sans flex flex-col justify-between select-none">
      
      {/* 1. TOP STATUS BAR (ICU HEADER) */}
      <header className="bg-slate-900/90 backdrop-blur border border-slate-800 rounded-2xl p-4 flex flex-wrap justify-between items-center gap-4 shadow-2xl">
        <div className="flex items-center space-x-4">
          <div className="w-12 h-12 rounded-xl bg-emerald-500/10 border border-emerald-500/30 flex items-center justify-center">
            <Activity className="w-7 h-7 text-emerald-400 animate-pulse" />
          </div>
          <div>
            <div className="flex items-center space-x-2">
              <span className="text-xl font-black tracking-wider text-white">BEDSIDE ICU MONITOR</span>
              <span className="px-2.5 py-0.5 rounded-full text-xs font-bold bg-blue-500/20 text-blue-400 border border-blue-500/30">
                BED #{patientId} • ROOM 101
              </span>
            </div>
            <p className="text-sm text-slate-400">
              Patient: <span className="text-slate-200 font-semibold">{user?.fullName || 'John Doe'}</span>
            </p>
          </div>
        </div>

        {/* Center: System Status / Leads Off Warning */}
        {isOffline ? (
          <div className="px-4 py-1.5 rounded-xl bg-amber-500/20 border border-amber-500/50 flex items-center space-x-2 text-amber-400 font-bold animate-pulse">
            <WifiOff className="w-5 h-5" />
            <span>SENSOR OFFLINE / LEADS OFF</span>
          </div>
        ) : currentVitals?.isCritical ? (
          <div className="px-4 py-1.5 rounded-xl bg-red-600/30 border border-red-500 flex items-center space-x-2 text-red-400 font-bold animate-ping">
            <AlertTriangle className="w-5 h-5" />
            <span>CRITICAL ALERT: {currentVitals.ecgPattern}</span>
          </div>
        ) : (
          <div className="px-4 py-1.5 rounded-xl bg-emerald-500/10 border border-emerald-500/30 flex items-center space-x-2 text-emerald-400 font-medium">
            <Wifi className="w-4 h-4" />
            <span>TELEMETRY ONLINE • NORMAL RHYTHM</span>
          </div>
        )}

        {/* Right: Controls & Time */}
        <div className="flex items-center space-x-4">
          <button
            onClick={toggleSound}
            className={`p-2.5 rounded-xl border transition-all ${
              isMuted 
                ? 'bg-slate-800 text-slate-400 border-slate-700 hover:text-white' 
                : 'bg-emerald-500/20 text-emerald-400 border-emerald-500/40 shadow-[0_0_15px_rgba(16,185,129,0.3)]'
            }`}
            title={isMuted ? 'Unmute Audio Beeps' : 'Mute Audio'}
          >
            {isMuted ? <VolumeX className="w-5 h-5" /> : <Volume2 className="w-5 h-5 animate-pulse" />}
          </button>

          <button
            onClick={toggleFullscreen}
            className="p-2.5 rounded-xl bg-slate-800 text-slate-400 border border-slate-700 hover:text-white transition-all"
            title="Toggle Fullscreen"
          >
            {isFullscreen ? <Minimize2 className="w-5 h-5" /> : <Maximize2 className="w-5 h-5" />}
          </button>

          <div className="text-right pl-3 border-l border-slate-800">
            <p className="text-2xl font-black font-mono tracking-tight text-white">
              {currentTime.toLocaleTimeString([], { hour: '2-digit', minute: '2-digit', second: '2-digit' })}
            </p>
            <p className="text-xs text-slate-400">
              {currentTime.toLocaleDateString([], { weekday: 'short', month: 'short', day: 'numeric' })}
            </p>
          </div>
        </div>
      </header>

      {/* 2. MAIN TELEMETRY DISPLAY */}
      <main className="my-4 flex-1 grid grid-cols-1 lg:grid-cols-4 gap-4">
        
        {/* ECG Waveform Oscilloscope (Takes 3 columns on large screens) */}
        <div className="lg:col-span-3 bg-[#050c14] border border-slate-800 rounded-3xl p-5 flex flex-col justify-between shadow-2xl relative overflow-hidden">
          
          {/* Waveform Header */}
          <div className="flex justify-between items-center mb-2 z-10">
            <div className="flex items-center space-x-3">
              <span className="font-mono text-emerald-400 font-bold tracking-widest text-lg">ECG LEAD II</span>
              <span className="text-xs font-mono text-slate-500">25 mm/s • 10 mm/mV</span>
            </div>
            <div className="flex items-center space-x-4">
              <span className="text-xs font-mono text-slate-400">
                FILTER: 0.5 - 40 Hz
              </span>
              <span className={`px-2 py-0.5 rounded text-xs font-bold font-mono ${
                isOffline ? 'bg-slate-800 text-slate-500' : 'bg-emerald-950 text-emerald-400 border border-emerald-800'
              }`}>
                {isOffline ? 'NO SIGNAL' : (currentVitals?.ecgPattern || 'NORMAL SINUS')}
              </span>
            </div>
          </div>

          {/* Canvas Waveform View */}
          <div className="relative flex-1 w-full min-h-[220px] rounded-2xl overflow-hidden bg-[#030911] border border-slate-900">
            <canvas ref={canvasRef} className="w-full h-full block" />
            
            {/* Warning Overlay on Leads Off */}
            {isOffline && (
              <div className="absolute inset-0 bg-slate-950/60 backdrop-blur-xs flex items-center justify-center">
                <div className="text-center p-4 rounded-2xl border border-amber-500/30 bg-amber-500/10">
                  <AlertTriangle className="w-10 h-10 text-amber-400 mx-auto mb-2 animate-bounce" />
                  <p className="text-lg font-bold text-amber-300">LEADS OFF / SENSOR OFFLINE</p>
                  <p className="text-xs text-slate-400 mt-1">Check AD8232 electrode pads or ESP32 connection</p>
                </div>
              </div>
            )}
          </div>

          {/* Waveform Footer */}
          <div className="flex justify-between items-center mt-2 text-xs font-mono text-slate-500 z-10">
            <span>SWEEP SPEED: 25mm/s</span>
            <span>REAL-TIME STREAM VIA MQTT & SIGNALR</span>
          </div>
        </div>

        {/* 3. NEON ICU NUMERIC METRICS (Right Column) */}
        <div className="grid grid-cols-2 lg:grid-cols-1 gap-4">
          
          {/* HEART RATE (BPM) - NEON GREEN */}
          <div className={`rounded-3xl p-4 border transition-all duration-300 flex flex-col justify-between ${
            isOffline ? 'bg-slate-900/60 border-slate-800' :
            (currentVitals?.heartRate && (currentVitals.heartRate < 50 || currentVitals.heartRate > 120))
              ? 'bg-red-950/40 border-red-500/60 shadow-[0_0_30px_rgba(239,68,68,0.3)] animate-pulse'
              : 'bg-emerald-950/20 border-emerald-500/40 shadow-[0_0_25px_rgba(34,197,94,0.15)]'
          }`}>
            <div className="flex justify-between items-start">
              <div>
                <p className="text-xs font-bold tracking-widest text-emerald-400 uppercase">HEART RATE</p>
                <p className="text-[10px] text-slate-400">PULSE (bpm)</p>
              </div>
              <Heart className={`w-6 h-6 ${isOffline ? 'text-slate-600' : 'text-emerald-400 animate-pulse'}`} />
            </div>
            <div className="my-1 flex items-baseline justify-between">
              <span className={`text-5xl lg:text-6xl font-black font-mono tracking-tighter ${
                isOffline ? 'text-slate-600' : 'text-emerald-400'
              }`}>
                {isOffline ? '--' : (currentVitals?.heartRate || '--')}
              </span>
              <span className="text-xs font-mono text-emerald-500/80">60-100</span>
            </div>
            <div className="text-[10px] text-slate-400 flex justify-between border-t border-emerald-500/20 pt-1">
              <span>ALARM LIMITS</span>
              <span>50 - 120</span>
            </div>
          </div>

          {/* SPO2 (OXYGEN) - NEON CYAN */}
          <div className={`rounded-3xl p-4 border transition-all duration-300 flex flex-col justify-between ${
            isOffline ? 'bg-slate-900/60 border-slate-800' :
            (currentVitals?.spO2 && currentVitals.spO2 < 90)
              ? 'bg-red-950/40 border-red-500/60 shadow-[0_0_30px_rgba(239,68,68,0.3)] animate-pulse'
              : 'bg-cyan-950/20 border-cyan-500/40 shadow-[0_0_25px_rgba(6,182,212,0.15)]'
          }`}>
            <div className="flex justify-between items-start">
              <div>
                <p className="text-xs font-bold tracking-widest text-cyan-400 uppercase">SpO2</p>
                <p className="text-[10px] text-slate-400">OXYGEN (%)</p>
              </div>
              <Wind className={`w-6 h-6 ${isOffline ? 'text-slate-600' : 'text-cyan-400'}`} />
            </div>
            <div className="my-1 flex items-baseline justify-between">
              <span className={`text-5xl lg:text-6xl font-black font-mono tracking-tighter ${
                isOffline ? 'text-slate-600' : 'text-cyan-400'
              }`}>
                {isOffline ? '--' : (currentVitals?.spO2 || '--')}
              </span>
              <span className="text-xs font-mono text-cyan-500/80">&gt; 95%</span>
            </div>
            <div className="text-[10px] text-slate-400 flex justify-between border-t border-cyan-500/20 pt-1">
              <span>PLETH PULSE</span>
              <span className={currentVitals?.spO2 && currentVitals.spO2 >= 95 ? 'text-cyan-400' : 'text-red-400'}>
                {isOffline ? '--' : (currentVitals?.spO2 && currentVitals.spO2 >= 95 ? 'OPTIMAL' : 'LOW')}
              </span>
            </div>
          </div>

          {/* TEMPERATURE - NEON AMBER */}
          <div className={`rounded-3xl p-4 border transition-all duration-300 flex flex-col justify-between ${
            isOffline ? 'bg-slate-900/60 border-slate-800' :
            (currentVitals?.temperature && (currentVitals.temperature > 38.5 || currentVitals.temperature < 35.5))
              ? 'bg-amber-950/40 border-amber-500/60 shadow-[0_0_30px_rgba(245,158,11,0.3)] animate-pulse'
              : 'bg-amber-950/20 border-amber-500/40 shadow-[0_0_25px_rgba(245,158,11,0.15)]'
          }`}>
            <div className="flex justify-between items-start">
              <div>
                <p className="text-xs font-bold tracking-widest text-amber-400 uppercase">TEMP</p>
                <p className="text-[10px] text-slate-400">BODY (°C)</p>
              </div>
              <Thermometer className={`w-6 h-6 ${isOffline ? 'text-slate-600' : 'text-amber-400'}`} />
            </div>
            <div className="my-1 flex items-baseline justify-between">
              <span className={`text-4xl lg:text-5xl font-black font-mono tracking-tighter ${
                isOffline ? 'text-slate-600' : 'text-amber-400'
              }`}>
                {isOffline ? '--' : (currentVitals?.temperature ? currentVitals.temperature.toFixed(1) : '--')}
              </span>
              <span className="text-xs font-mono text-amber-500/80">36.5 - 37.5</span>
            </div>
            <div className="text-[10px] text-slate-400 flex justify-between border-t border-amber-500/20 pt-1">
              <span>STATUS</span>
              <span>{isOffline ? '--' : (currentVitals?.temperature && currentVitals.temperature > 38.0 ? 'FEVER' : 'NORMAL')}</span>
            </div>
          </div>

          {/* GLUCOSE - NEON PINK */}
          <div className={`rounded-3xl p-4 border transition-all duration-300 flex flex-col justify-between ${
            isOffline ? 'bg-slate-900/60 border-slate-800' :
            (currentVitals?.glucose && (currentVitals.glucose < 70 || currentVitals.glucose > 250))
              ? 'bg-pink-950/40 border-pink-500/60 shadow-[0_0_30px_rgba(236,72,153,0.3)] animate-pulse'
              : 'bg-pink-950/20 border-pink-500/40 shadow-[0_0_25px_rgba(236,72,153,0.15)]'
          }`}>
            <div className="flex justify-between items-start">
              <div>
                <p className="text-xs font-bold tracking-widest text-pink-400 uppercase">GLUCOSE</p>
                <p className="text-[10px] text-slate-400">ACCU-CHEK (mg/dL)</p>
              </div>
              <Droplet className={`w-6 h-6 ${isOffline ? 'text-slate-600' : 'text-pink-400'}`} />
            </div>
            <div className="my-1 flex items-baseline justify-between">
              <span className={`text-4xl lg:text-5xl font-black font-mono tracking-tighter ${
                isOffline ? 'text-slate-600' : (currentVitals?.glucose ? Math.round(currentVitals.glucose) : '--')
              }`}>
                {isOffline ? '--' : (currentVitals?.glucose ? Math.round(currentVitals.glucose) : '--')}
              </span>
              <span className="text-xs font-mono text-pink-500/80">70 - 140</span>
            </div>
            <div className="text-[10px] text-slate-400 flex justify-between border-t border-pink-500/20 pt-1">
              <span>READING</span>
              <span>{isOffline ? '--' : (currentVitals?.glucose ? 'FASTING' : 'PENDING')}</span>
            </div>
          </div>

        </div>

      </main>

      {/* 4. SMART ROOM CONTROLS FOOTER */}
      <footer className="grid grid-cols-1 md:grid-cols-2 gap-4 mt-2">
        
        {/* ROOM LIGHTS TOGGLE */}
        <button
          onClick={toggleLight}
          disabled={loadingAction}
          className={`rounded-2xl p-4 flex items-center justify-between border transition-all duration-300 transform active:scale-98 ${
            lightOn
              ? 'bg-yellow-400 text-yellow-950 border-yellow-300 shadow-[0_0_30px_rgba(250,204,21,0.5)] font-bold'
              : 'bg-slate-900/80 text-slate-300 border-slate-800 hover:bg-slate-800/80'
          }`}
        >
          <div className="flex items-center space-x-4">
            <div className={`p-3 rounded-xl ${lightOn ? 'bg-yellow-950/20 text-yellow-950' : 'bg-slate-800 text-slate-400'}`}>
              <Lightbulb className="w-8 h-8" />
            </div>
            <div className="text-left">
              <p className="text-lg font-bold">{lightOn ? 'Room Lights are ON' : 'Room Lights are OFF'}</p>
              <p className="text-xs opacity-80">Tap to toggle room smart illumination</p>
            </div>
          </div>
          <span className={`px-4 py-2 rounded-xl text-sm font-bold ${
            lightOn ? 'bg-yellow-950 text-yellow-300' : 'bg-slate-800 text-slate-400'
          }`}>
            {lightOn ? 'ACTIVE' : 'OFF'}
          </span>
        </button>

        {/* NURSE CALL BUTTON */}
        <button
          onClick={toggleNurseCall}
          disabled={loadingAction}
          className={`rounded-2xl p-4 flex items-center justify-between border transition-all duration-300 transform active:scale-98 ${
            nurseCallActive
              ? 'bg-red-600 text-white border-red-500 shadow-[0_0_40px_rgba(220,38,38,0.8)] animate-pulse font-bold'
              : 'bg-slate-900/80 text-slate-300 border-slate-800 hover:bg-slate-800/80'
          }`}
        >
          <div className="flex items-center space-x-4">
            <div className={`p-3 rounded-xl ${nurseCallActive ? 'bg-white text-red-600' : 'bg-red-500/10 text-red-400'}`}>
              {nurseCallActive ? <CheckCircle className="w-8 h-8" /> : <Bell className="w-8 h-8" />}
            </div>
            <div className="text-left">
              <p className="text-lg font-bold">{nurseCallActive ? 'Nurse Alerted! Help is coming' : 'Call Nurse'}</p>
              <p className="text-xs opacity-80">
                {nurseCallActive ? 'Emergency call broadcasted to station. Tap to cancel.' : 'Emergency bedside assistance request'}
              </p>
            </div>
          </div>
          <span className={`px-4 py-2 rounded-xl text-sm font-bold ${
            nurseCallActive ? 'bg-white text-red-600' : 'bg-red-500/20 text-red-400 border border-red-500/30'
          }`}>
            {nurseCallActive ? 'DISPATCHED' : 'CALL'}
          </span>
        </button>

      </footer>

    </div>
  );
};

export default PatientSmartRoomTablet;
