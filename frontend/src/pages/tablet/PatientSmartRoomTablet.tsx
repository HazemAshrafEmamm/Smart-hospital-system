import { useState, useEffect, useRef } from 'react';
import { Link } from 'react-router-dom';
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
  WifiOff,
  ArrowLeft,
  ShieldCheck,
  Clock,
  Tv,
  Power,
  ChevronUp,
  ChevronDown,
  Flame,
  Droplets,
  Radio,
  Plus,
  Send,
  Trash2,
  Fan,
  Snowflake,
  Sparkles,
  RefreshCw,
  BellOff,
  RotateCcw
} from 'lucide-react';
import { useAuth } from '../../hooks/useAuth';
import { useVitals } from '../../hooks/useVitals';
import { useSmartRoom, type IrDeviceCategory } from '../../hooks/useSmartRoom';

type ActiveTabletTab = 'healthcare' | 'smartroom';

const CATEGORY_LABELS: Record<IrDeviceCategory, string> = {
  fan: 'Fan',
  tv: 'Television',
  ac: 'Air Conditioner',
  custom: 'Other Appliance'
};

const PatientSmartRoomTablet = () => {
  const { user } = useAuth();
  const { vitalsData, connectionState: vitalsHubState } = useVitals();
  const roomId = '101';
  const {
    roomState,
    lastCapturedIr,
    clearLastCapturedIr,
    hubStatus: roomHubState,
    busyCommand,
    savedButtons,
    sendTvCommand,
    sendUniversalIr,
    controlLight,
    controlBuzzer,
    addSavedButton,
    removeSavedButton
  } = useSmartRoom(roomId);

  // Active Tab
  const [activeTab, setActiveTab] = useState<ActiveTabletTab>('healthcare');
  const healthcareTabRef = useRef<HTMLButtonElement | null>(null);
  const smartRoomTabRef = useRef<HTMLButtonElement | null>(null);

  // Emergency Nurse Call State
  const [nurseCallActive, setNurseCallActive] = useState(false);

  // Monitor Utilities State
  const [isFullscreen, setIsFullscreen] = useState(false);
  const [isMuted, setIsMuted] = useState(true);
  const [patientId] = useState<number>(1);
  const [currentTime, setCurrentTime] = useState(new Date());

  // Guided Smart Remote Learning State
  const [irCategory, setIrCategory] = useState<IrDeviceCategory>('fan');
  const [irLabel, setIrLabel] = useState('');
  const [selectedCategoryFilter, setSelectedCategoryFilter] = useState<'all' | IrDeviceCategory>('all');
  const [irFeedback, setIrFeedback] = useState<string | null>(null);

  // Web Audio Context Reference
  const audioCtxRef = useRef<AudioContext | null>(null);

  // Get current patient vitals
  const currentVitals = vitalsData[patientId] || vitalsData[roomId] || vitalsData['1'];

  // Clock
  useEffect(() => {
    const timer = setInterval(() => setCurrentTime(new Date()), 1000);
    return () => clearInterval(timer);
  }, []);

  // Auto-clear feedback notice
  useEffect(() => {
    if (!irFeedback) return;
    const t = setTimeout(() => setIrFeedback(null), 3000);
    return () => clearTimeout(t);
  }, [irFeedback]);

  // Web Audio initialization
  const initAudio = () => {
    if (!audioCtxRef.current) {
      const AudioCtxClass =
        window.AudioContext ||
        (window as unknown as { webkitAudioContext: typeof AudioContext }).webkitAudioContext;
      if (AudioCtxClass) {
        audioCtxRef.current = new AudioCtxClass();
      }
    }
    if (audioCtxRef.current && audioCtxRef.current.state === 'suspended') {
      audioCtxRef.current.resume();
    }
  };

  const playPulseBeep = () => {
    if (isMuted || !audioCtxRef.current) return;
    try {
      const ctx = audioCtxRef.current;
      const osc = ctx.createOscillator();
      const gain = ctx.createGain();
      osc.type = 'sine';
      osc.frequency.setValueAtTime(880, ctx.currentTime);
      gain.gain.setValueAtTime(0.08, ctx.currentTime);
      gain.gain.exponentialRampToValueAtTime(0.001, ctx.currentTime + 0.08);
      osc.connect(gain);
      gain.connect(ctx.destination);
      osc.start();
      osc.stop(ctx.currentTime + 0.09);
    } catch {
      // Audio play blocked
    }
  };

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
    } catch {
      // Audio play error
    }
  };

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

  const handleTabKeyDown = (e: React.KeyboardEvent<HTMLDivElement>) => {
    if (e.key === 'ArrowRight' || e.key === 'ArrowLeft') {
      e.preventDefault();
      const next: ActiveTabletTab = activeTab === 'healthcare' ? 'smartroom' : 'healthcare';
      setActiveTab(next);
      if (next === 'healthcare') {
        healthcareTabRef.current?.focus();
      } else {
        smartRoomTabRef.current?.focus();
      }
    }
  };

  const handleTestCapturedSignal = async () => {
    if (!lastCapturedIr) return;
    await sendUniversalIr({
      protocol: lastCapturedIr.protocol || 'NEC',
      hexCode: lastCapturedIr.hexCode,
      bits: lastCapturedIr.bits || 32,
      label: irLabel.trim() || 'Test Button'
    });
    setIrFeedback('Test signal sent to appliance!');
  };

  const handleSaveCapturedButton = (e: React.FormEvent) => {
    e.preventDefault();
    if (!lastCapturedIr || !irLabel.trim()) return;
    addSavedButton({
      category: irCategory,
      label: irLabel.trim(),
      protocol: lastCapturedIr.protocol || 'NEC',
      hexCode: lastCapturedIr.hexCode,
      bits: lastCapturedIr.bits || 32
    });
    setIrLabel('');
    clearLastCapturedIr();
    setIrFeedback('Remote button saved! You can now tap it anytime on the left.');
  };

  // Strip any raw hex parenthetical if old cached state had one
  const cleanActionLabel = (raw?: string) => {
    if (!raw) return 'Ready';
    return raw.replace(/\s*\(0x[0-9a-fA-F]+\)/g, '').trim() || 'Ready';
  };

  // Vitals Calculations
  const isVitalsOffline = !currentVitals || currentVitals.isOffline || vitalsHubState !== 'Connected';

  const hrValue = !isVitalsOffline && currentVitals?.heartRate ? currentVitals.heartRate : null;
  const hrAbnormal = hrValue !== null && (hrValue < 50 || hrValue > 120);
  const hrProgress = hrValue ? Math.min(100, Math.max(10, ((hrValue - 40) / (140 - 40)) * 100)) : 0;

  const spo2Value = !isVitalsOffline && currentVitals?.spO2 ? currentVitals.spO2 : null;
  const spo2Abnormal = spo2Value !== null && spo2Value < 92;
  const spo2Progress = spo2Value ? Math.min(100, Math.max(10, ((spo2Value - 80) / 20) * 100)) : 0;

  const tempValue = !isVitalsOffline && currentVitals?.temperature ? currentVitals.temperature : null;
  const tempAbnormal = tempValue !== null && (tempValue > 38.0 || tempValue < 35.5);
  const tempProgress = tempValue ? Math.min(100, Math.max(10, ((tempValue - 35) / (41 - 35)) * 100)) : 0;

  const glucoseValue = !isVitalsOffline && currentVitals?.glucose ? Math.round(currentVitals.glucose) : null;
  const glucoseAbnormal = glucoseValue !== null && (glucoseValue < 70 || glucoseValue > 200);
  const glucoseProgress = glucoseValue ? Math.min(100, Math.max(10, ((glucoseValue - 50) / (250 - 50)) * 100)) : 0;

  const filteredSavedButtons =
    selectedCategoryFilter === 'all'
      ? savedButtons
      : savedButtons.filter(b => b.category === selectedCategoryFilter);

  const getCategoryIcon = (cat: IrDeviceCategory) => {
    switch (cat) {
      case 'fan':
        return <Fan className="w-4 h-4 text-sky-600" aria-hidden="true" />;
      case 'tv':
        return <Tv className="w-4 h-4 text-indigo-600" aria-hidden="true" />;
      case 'ac':
        return <Snowflake className="w-4 h-4 text-cyan-600" aria-hidden="true" />;
      default:
        return <Radio className="w-4 h-4 text-violet-600" aria-hidden="true" />;
    }
  };

  return (
    <div className="min-h-screen bg-gradient-to-br from-slate-50 via-slate-100/70 to-indigo-50/60 text-slate-800 p-4 md:p-6 font-sans flex flex-col gap-5 select-none">
      {/* 1. TOP CLINICAL HEADER */}
      <header className="bg-white border border-slate-200/90 rounded-2xl px-5 py-3.5 flex flex-wrap justify-between items-center gap-4 shadow-sm">
        <div className="flex items-center gap-3.5">
          <Link
            to="/patient"
            aria-label="Back to Patient Portal"
            className="min-h-[44px] min-w-[44px] rounded-xl bg-slate-100 hover:bg-slate-200/80 text-slate-600 flex items-center justify-center transition-colors border border-slate-200/80"
            title="Back to Patient Portal"
          >
            <ArrowLeft className="w-5 h-5" aria-hidden="true" />
          </Link>

          <div className="w-11 h-11 rounded-xl bg-indigo-50 border border-indigo-100 flex items-center justify-center">
            <Activity className="w-6 h-6 text-indigo-600" aria-hidden="true" />
          </div>

          <div>
            <div className="flex flex-wrap items-center gap-2">
              <h1 className="text-lg md:text-xl font-bold tracking-tight text-slate-900 [text-wrap:balance]">
                Smart Bedside Patient Console
              </h1>
              <span className="px-2.5 py-0.5 rounded-full text-xs font-semibold bg-indigo-50 text-indigo-700 border border-indigo-200/80">
                Bed #{patientId} • Room {roomId}
              </span>
            </div>
            <p className="text-xs md:text-sm text-slate-500">
              Patient: <span className="text-slate-800 font-semibold">{user?.fullName || 'Patient'}</span>
            </p>
          </div>
        </div>

        {/* Center: Clean Connection Status Pills */}
        <div className="flex flex-wrap items-center gap-2">
          <span
            className={`px-3 py-1.5 rounded-xl text-xs font-semibold border flex items-center gap-1.5 ${
              isVitalsOffline
                ? 'bg-slate-100 text-slate-600 border-slate-200'
                : currentVitals?.isCritical
                  ? 'bg-red-50 text-red-700 border-red-300 animate-pulse'
                  : 'bg-emerald-50 text-emerald-700 border-emerald-200'
            }`}
          >
            {isVitalsOffline ? (
              <WifiOff className="w-3.5 h-3.5 text-slate-400" aria-hidden="true" />
            ) : (
              <Wifi className="w-3.5 h-3.5 text-emerald-600" aria-hidden="true" />
            )}
            <span>Health Monitor: {isVitalsOffline ? 'Standby' : 'Connected'}</span>
          </span>

          <span
            className={`px-3 py-1.5 rounded-xl text-xs font-semibold border flex items-center gap-1.5 ${
              roomState.smokeAlert
                ? 'bg-red-600 text-white border-red-600 animate-pulse'
                : roomState.isOnline
                  ? 'bg-indigo-50 text-indigo-700 border-indigo-200'
                  : roomHubState === 'Connected'
                    ? 'bg-slate-100 text-slate-600 border-slate-200'
                    : 'bg-amber-50 text-amber-700 border-amber-200'
            }`}
          >
            <Radio className="w-3.5 h-3.5" aria-hidden="true" />
            <span>
              Smart Room: {roomState.smokeAlert ? 'SMOKE ALERT' : roomState.isOnline ? 'Connected' : 'Standby'}
            </span>
          </span>
        </div>

        {/* Right: Audio, Fullscreen & Clock */}
        <div className="flex items-center gap-2.5">
          <button
            type="button"
            onClick={toggleSound}
            aria-label={isMuted ? 'Unmute pulse audio beeps' : 'Mute pulse audio beeps'}
            className={`min-h-[44px] min-w-[44px] p-2.5 rounded-xl border transition-all flex items-center justify-center ${
              isMuted
                ? 'bg-slate-50 text-slate-500 border-slate-200 hover:bg-slate-100 hover:text-slate-700'
                : 'bg-indigo-50 text-indigo-600 border-indigo-200 shadow-xs'
            }`}
            title={isMuted ? 'Unmute Audio Beeps' : 'Mute Audio'}
          >
            {isMuted ? <VolumeX className="w-5 h-5" aria-hidden="true" /> : <Volume2 className="w-5 h-5" aria-hidden="true" />}
          </button>

          <button
            type="button"
            onClick={toggleFullscreen}
            aria-label={isFullscreen ? 'Exit fullscreen' : 'Enter fullscreen'}
            className="min-h-[44px] min-w-[44px] p-2.5 rounded-xl bg-slate-50 text-slate-500 border border-slate-200 hover:bg-slate-100 hover:text-slate-700 transition-all flex items-center justify-center"
            title="Toggle Fullscreen"
          >
            {isFullscreen ? <Minimize2 className="w-5 h-5" aria-hidden="true" /> : <Maximize2 className="w-5 h-5" aria-hidden="true" />}
          </button>

          <div className="text-right pl-3 border-l border-slate-200">
            <p className="text-xl font-bold font-mono tabular-nums tracking-tight text-slate-900">
              {currentTime.toLocaleTimeString([], { hour: '2-digit', minute: '2-digit', second: '2-digit' })}
            </p>
            <p className="text-xs text-slate-500">
              {currentTime.toLocaleDateString([], { weekday: 'short', month: 'short', day: 'numeric' })}
            </p>
          </div>
        </div>
      </header>

      {/* GLOBAL SMOKE EMERGENCY BANNER */}
      {roomState.smokeAlert && (
        <div
          role="alert"
          className="bg-red-600 text-white rounded-2xl p-4 shadow-lg border border-red-500 flex flex-wrap items-center justify-between gap-4"
        >
          <div className="flex items-center gap-3.5">
            <div className="w-11 h-11 rounded-xl bg-white/15 flex items-center justify-center">
              <Flame className="w-6 h-6 text-white animate-bounce" aria-hidden="true" />
            </div>
            <div>
              <p className="font-bold text-base md:text-lg">
                Warning: Smoke Detected in Room {roomId} ({roomState.smokePercent}%)
              </p>
              <p className="text-xs text-red-100">
                Room safety alarm activated automatically. Nursing and facility staff have been notified.
              </p>
            </div>
          </div>

          <button
            type="button"
            onClick={() => controlBuzzer('buzzer_mute', { muted: !roomState.buzzerMuted })}
            className="min-h-[44px] px-4 py-2 rounded-xl bg-white text-red-700 font-bold text-xs uppercase tracking-wider hover:bg-red-50 transition-colors flex items-center gap-2"
          >
            <BellOff className="w-4 h-4" aria-hidden="true" />
            <span>{roomState.buzzerMuted ? 'Unmute Alarm' : 'Silence Alarm'}</span>
          </button>
        </div>
      )}

      {/* 2. ACCESSIBLE TABLIST (Healthcare Vitals vs. Smart Room Controls) */}
      <div className="bg-white border border-slate-200/90 rounded-2xl px-4 flex items-center justify-between flex-wrap gap-3 shadow-xs">
        <div
          role="tablist"
          aria-label="Bedside Console Sections"
          onKeyDown={handleTabKeyDown}
          className="flex items-center gap-2 overflow-x-auto"
        >
          <button
            ref={healthcareTabRef}
            type="button"
            role="tab"
            id="tab-healthcare"
            aria-selected={activeTab === 'healthcare'}
            tabIndex={activeTab === 'healthcare' ? 0 : -1}
            onClick={() => setActiveTab('healthcare')}
            className={`relative min-h-[54px] px-5 py-3 flex items-center gap-2.5 text-sm font-semibold transition-colors whitespace-nowrap ${
              activeTab === 'healthcare'
                ? 'text-indigo-700 after:content-[""] after:absolute after:inset-x-2 after:bottom-0 after:border-b-[3px] after:border-indigo-600'
                : 'text-slate-500 hover:text-slate-800'
            }`}
          >
            <Heart className="w-4 h-4" aria-hidden="true" />
            <span>Healthcare Vitals</span>
          </button>

          <button
            ref={smartRoomTabRef}
            type="button"
            role="tab"
            id="tab-smartroom"
            aria-selected={activeTab === 'smartroom'}
            tabIndex={activeTab === 'smartroom' ? 0 : -1}
            onClick={() => setActiveTab('smartroom')}
            className={`relative min-h-[54px] px-5 py-3 flex items-center gap-2.5 text-sm font-semibold transition-colors whitespace-nowrap ${
              activeTab === 'smartroom'
                ? 'text-indigo-700 after:content-[""] after:absolute after:inset-x-2 after:bottom-0 after:border-b-[3px] after:border-indigo-600'
                : 'text-slate-500 hover:text-slate-800'
            }`}
          >
            <Sparkles className="w-4 h-4" aria-hidden="true" />
            <span>Smart Room Controls</span>
          </button>
        </div>

        {/* Quick Live Room Climate Pill */}
        <div className="hidden sm:flex items-center gap-3 text-xs text-slate-600 py-2">
          <span className="flex items-center gap-1.5 bg-slate-50 px-3 py-1.5 rounded-xl border border-slate-200/80">
            <Thermometer className="w-3.5 h-3.5 text-amber-500" aria-hidden="true" />
            <span>Room: <strong>{roomState.temperature.toFixed(1)}°C</strong></span>
          </span>
          <span className="flex items-center gap-1.5 bg-slate-50 px-3 py-1.5 rounded-xl border border-slate-200/80">
            <Droplets className="w-3.5 h-3.5 text-sky-500" aria-hidden="true" />
            <span>Humidity: <strong>{roomState.humidity.toFixed(0)}%</strong></span>
          </span>
          <span className="flex items-center gap-1.5 bg-slate-50 px-3 py-1.5 rounded-xl border border-slate-200/80">
            <Lightbulb className={`w-3.5 h-3.5 ${roomState.lightOn ? 'text-amber-500' : 'text-slate-400'}`} aria-hidden="true" />
            <span>Lighting: <strong>{roomState.lightOn ? 'On' : 'Off'}</strong></span>
          </span>
        </div>
      </div>

      {/* =====================================================================
          TAB PANEL 1: HEALTHCARE VITALS
         ===================================================================== */}
      <div
        role="tabpanel"
        aria-labelledby="tab-healthcare"
        hidden={activeTab !== 'healthcare'}
        className="flex-1"
      >
        {activeTab === 'healthcare' && (
          <div className="flex flex-col gap-5 h-full">
            {/* Health Safety Overview Banner */}
            <section className="bg-white border border-slate-200/90 rounded-2xl p-5 shadow-sm flex flex-wrap items-center justify-between gap-4">
              <div className="flex items-center gap-4">
                <div
                  className={`w-12 h-12 rounded-2xl flex items-center justify-center border ${
                    isVitalsOffline
                      ? 'bg-slate-100 border-slate-200 text-slate-500'
                      : currentVitals?.isCritical
                        ? 'bg-red-50 border-red-200 text-red-600'
                        : 'bg-emerald-50 border-emerald-200 text-emerald-600'
                  }`}
                >
                  {currentVitals?.isCritical && !isVitalsOffline ? (
                    <AlertTriangle className="w-6 h-6" aria-hidden="true" />
                  ) : (
                    <ShieldCheck className="w-6 h-6" aria-hidden="true" />
                  )}
                </div>
                <div>
                  <h2 className="text-base md:text-lg font-bold text-slate-900 [text-wrap:balance]">
                    {isVitalsOffline
                      ? 'Bedside Health Monitor Standby'
                      : currentVitals?.isCritical
                        ? 'Attention Required — Vital Sign Outside Safe Range'
                        : 'All Monitored Vital Signs Within Safe Clinical Range'}
                  </h2>
                  <p className="text-sm text-slate-500">
                    {isVitalsOffline
                      ? 'Waiting for bedside sensor connection to stream live pulse, oxygen, temperature, and blood sugar.'
                      : 'Continuous real-time health monitoring synced with the Central Nursing Station.'}
                  </p>
                </div>
              </div>

              <div className="flex items-center gap-2 text-xs font-medium text-slate-500 bg-slate-50 px-3.5 py-2 rounded-xl border border-slate-200/80">
                <Clock className="w-4 h-4 text-indigo-500" aria-hidden="true" />
                <span>
                  Last Sync:{' '}
                  <strong className="text-slate-700 font-mono tabular-nums">
                    {!isVitalsOffline && currentVitals?.timestamp
                      ? new Date(currentVitals.timestamp).toLocaleTimeString([], {
                          hour: '2-digit',
                          minute: '2-digit',
                          second: '2-digit'
                        })
                      : 'Awaiting Data'}
                  </strong>
                </span>
              </div>
            </section>

            {/* 4 Medical Vitals Cards */}
            <div className="grid grid-cols-1 sm:grid-cols-2 xl:grid-cols-4 gap-5 flex-1">
              {/* HEART RATE */}
              <article
                className={`bg-white rounded-2xl p-6 border transition-all duration-200 shadow-sm flex flex-col justify-between gap-5 ${
                  hrAbnormal ? 'border-red-300 ring-2 ring-red-100' : 'border-slate-200/90 hover:border-emerald-300'
                }`}
              >
                <header className="flex justify-between items-start">
                  <div>
                    <span className="text-xs font-bold tracking-wider text-emerald-700 uppercase bg-emerald-50 px-2.5 py-1 rounded-lg border border-emerald-200/70">
                      Heart Rate
                    </span>
                    <p className="text-xs text-slate-500 mt-2">Pulse Rate</p>
                  </div>
                  <div className="w-11 h-11 rounded-xl bg-emerald-50 border border-emerald-100 flex items-center justify-center">
                    <Heart
                      className={`w-5 h-5 ${isVitalsOffline ? 'text-slate-400' : 'text-emerald-600 animate-pulse'}`}
                      aria-hidden="true"
                    />
                  </div>
                </header>

                <div>
                  <div className="flex items-baseline gap-2">
                    <span
                      className={`text-5xl font-extrabold font-mono tabular-nums tracking-tight ${
                        isVitalsOffline ? 'text-slate-300' : hrAbnormal ? 'text-red-600' : 'text-slate-900'
                      }`}
                    >
                      {hrValue ?? '--'}
                    </span>
                    <span className="text-sm font-semibold text-slate-500">bpm</span>
                  </div>
                  <div className="mt-4 w-full h-2 bg-slate-100 rounded-full overflow-hidden">
                    <div
                      className={`h-full rounded-full transition-all duration-500 ${
                        isVitalsOffline ? 'bg-slate-200' : hrAbnormal ? 'bg-red-500' : 'bg-emerald-500'
                      }`}
                      style={{ width: `${isVitalsOffline ? 0 : hrProgress}%` }}
                    />
                  </div>
                </div>

                <footer className="text-xs text-slate-500 flex justify-between items-center border-t border-slate-100 pt-3">
                  <span>Normal: 60 – 100 bpm</span>
                  <span
                    className={`font-semibold ${
                      isVitalsOffline ? 'text-slate-400' : hrAbnormal ? 'text-red-600' : 'text-emerald-600'
                    }`}
                  >
                    {isVitalsOffline ? 'Standby' : hrAbnormal ? 'Check Pulse' : 'Normal'}
                  </span>
                </footer>
              </article>

              {/* SPO2 */}
              <article
                className={`bg-white rounded-2xl p-6 border transition-all duration-200 shadow-sm flex flex-col justify-between gap-5 ${
                  spo2Abnormal ? 'border-red-300 ring-2 ring-red-100' : 'border-slate-200/90 hover:border-sky-300'
                }`}
              >
                <header className="flex justify-between items-start">
                  <div>
                    <span className="text-xs font-bold tracking-wider text-sky-700 uppercase bg-sky-50 px-2.5 py-1 rounded-lg border border-sky-200/70">
                      Blood Oxygen
                    </span>
                    <p className="text-xs text-slate-500 mt-2">Oxygen Saturation</p>
                  </div>
                  <div className="w-11 h-11 rounded-xl bg-sky-50 border border-sky-100 flex items-center justify-center">
                    <Wind className={`w-5 h-5 ${isVitalsOffline ? 'text-slate-400' : 'text-sky-600'}`} aria-hidden="true" />
                  </div>
                </header>

                <div>
                  <div className="flex items-baseline gap-2">
                    <span
                      className={`text-5xl font-extrabold font-mono tabular-nums tracking-tight ${
                        isVitalsOffline ? 'text-slate-300' : spo2Abnormal ? 'text-red-600' : 'text-slate-900'
                      }`}
                    >
                      {spo2Value ?? '--'}
                    </span>
                    <span className="text-sm font-semibold text-slate-500">%</span>
                  </div>
                  <div className="mt-4 w-full h-2 bg-slate-100 rounded-full overflow-hidden">
                    <div
                      className={`h-full rounded-full transition-all duration-500 ${
                        isVitalsOffline ? 'bg-slate-200' : spo2Abnormal ? 'bg-red-500' : 'bg-sky-500'
                      }`}
                      style={{ width: `${isVitalsOffline ? 0 : spo2Progress}%` }}
                    />
                  </div>
                </div>

                <footer className="text-xs text-slate-500 flex justify-between items-center border-t border-slate-100 pt-3">
                  <span>Normal: 95 – 100%</span>
                  <span
                    className={`font-semibold ${
                      isVitalsOffline ? 'text-slate-400' : spo2Abnormal ? 'text-red-600' : 'text-sky-600'
                    }`}
                  >
                    {isVitalsOffline ? 'Standby' : spo2Value && spo2Value >= 95 ? 'Optimal' : 'Low'}
                  </span>
                </footer>
              </article>

              {/* BODY TEMP */}
              <article
                className={`bg-white rounded-2xl p-6 border transition-all duration-200 shadow-sm flex flex-col justify-between gap-5 ${
                  tempAbnormal ? 'border-amber-300 ring-2 ring-amber-100' : 'border-slate-200/90 hover:border-amber-300'
                }`}
              >
                <header className="flex justify-between items-start">
                  <div>
                    <span className="text-xs font-bold tracking-wider text-amber-700 uppercase bg-amber-50 px-2.5 py-1 rounded-lg border border-amber-200/70">
                      Body Temperature
                    </span>
                    <p className="text-xs text-slate-500 mt-2">Core Temperature</p>
                  </div>
                  <div className="w-11 h-11 rounded-xl bg-amber-50 border border-amber-100 flex items-center justify-center">
                    <Thermometer
                      className={`w-5 h-5 ${isVitalsOffline ? 'text-slate-400' : 'text-amber-600'}`}
                      aria-hidden="true"
                    />
                  </div>
                </header>

                <div>
                  <div className="flex items-baseline gap-2">
                    <span
                      className={`text-5xl font-extrabold font-mono tabular-nums tracking-tight ${
                        isVitalsOffline ? 'text-slate-300' : tempAbnormal ? 'text-amber-600' : 'text-slate-900'
                      }`}
                    >
                      {tempValue !== null ? tempValue.toFixed(1) : '--'}
                    </span>
                    <span className="text-sm font-semibold text-slate-500">°C</span>
                  </div>
                  <div className="mt-4 w-full h-2 bg-slate-100 rounded-full overflow-hidden">
                    <div
                      className={`h-full rounded-full transition-all duration-500 ${
                        isVitalsOffline ? 'bg-slate-200' : tempAbnormal ? 'bg-amber-500' : 'bg-amber-400'
                      }`}
                      style={{ width: `${isVitalsOffline ? 0 : tempProgress}%` }}
                    />
                  </div>
                </div>

                <footer className="text-xs text-slate-500 flex justify-between items-center border-t border-slate-100 pt-3">
                  <span>Normal: 36.5 – 37.5 °C</span>
                  <span
                    className={`font-semibold ${
                      isVitalsOffline ? 'text-slate-400' : tempAbnormal ? 'text-amber-600' : 'text-emerald-600'
                    }`}
                  >
                    {isVitalsOffline ? 'Standby' : tempValue && tempValue > 38.0 ? 'Fever' : 'Normal'}
                  </span>
                </footer>
              </article>

              {/* BLOOD GLUCOSE */}
              <article
                className={`bg-white rounded-2xl p-6 border transition-all duration-200 shadow-sm flex flex-col justify-between gap-5 ${
                  glucoseAbnormal ? 'border-rose-300 ring-2 ring-rose-100' : 'border-slate-200/90 hover:border-rose-300'
                }`}
              >
                <header className="flex justify-between items-start">
                  <div>
                    <span className="text-xs font-bold tracking-wider text-rose-700 uppercase bg-rose-50 px-2.5 py-1 rounded-lg border border-rose-200/70">
                      Blood Glucose
                    </span>
                    <p className="text-xs text-slate-500 mt-2">Blood Sugar Level</p>
                  </div>
                  <div className="w-11 h-11 rounded-xl bg-rose-50 border border-rose-100 flex items-center justify-center">
                    <Droplet
                      className={`w-5 h-5 ${isVitalsOffline ? 'text-slate-400' : 'text-rose-600'}`}
                      aria-hidden="true"
                    />
                  </div>
                </header>

                <div>
                  <div className="flex items-baseline gap-2">
                    <span
                      className={`text-5xl font-extrabold font-mono tabular-nums tracking-tight ${
                        isVitalsOffline || glucoseValue === null
                          ? 'text-slate-300'
                          : glucoseAbnormal
                            ? 'text-rose-600'
                            : 'text-slate-900'
                      }`}
                    >
                      {glucoseValue ?? '--'}
                    </span>
                    <span className="text-sm font-semibold text-slate-500">mg/dL</span>
                  </div>
                  <div className="mt-4 w-full h-2 bg-slate-100 rounded-full overflow-hidden">
                    <div
                      className={`h-full rounded-full transition-all duration-500 ${
                        isVitalsOffline || glucoseValue === null
                          ? 'bg-slate-200'
                          : glucoseAbnormal
                            ? 'bg-rose-500'
                            : 'bg-rose-400'
                      }`}
                      style={{ width: `${isVitalsOffline || glucoseValue === null ? 0 : glucoseProgress}%` }}
                    />
                  </div>
                </div>

                <footer className="text-xs text-slate-500 flex justify-between items-center border-t border-slate-100 pt-3">
                  <span>Target: 70 – 140 mg/dL</span>
                  <span
                    className={`font-semibold ${
                      isVitalsOffline || glucoseValue === null
                        ? 'text-slate-400'
                        : glucoseAbnormal
                          ? 'text-rose-600'
                          : 'text-emerald-600'
                    }`}
                  >
                    {isVitalsOffline
                      ? 'Standby'
                      : glucoseValue !== null
                        ? glucoseAbnormal
                          ? 'High / Low'
                          : 'Normal'
                        : 'Awaiting Reading'}
                  </span>
                </footer>
              </article>
            </div>
          </div>
        )}
      </div>

      {/* =====================================================================
          TAB PANEL 2: SMART ROOM CONTROLS
         ===================================================================== */}
      <div
        role="tabpanel"
        aria-labelledby="tab-smartroom"
        hidden={activeTab !== 'smartroom'}
        className="flex-1"
      >
        {activeTab === 'smartroom' && (
          <div className="flex flex-col gap-5">
            {/* ROW 1: ROOM CLIMATE, AIR SAFETY & ROOM LIGHTING */}
            <div className="grid grid-cols-1 lg:grid-cols-3 gap-5">
              {/* 1. ROOM CLIMATE */}
              <article className="bg-white rounded-2xl p-5 border border-slate-200/90 shadow-sm flex flex-col justify-between gap-4">
                <header className="flex items-center justify-between">
                  <div>
                    <span className="text-xs font-bold uppercase tracking-wider text-sky-700 bg-sky-50 px-2.5 py-1 rounded-lg border border-sky-200/70">
                      Room Climate
                    </span>
                    <p className="text-xs text-slate-500 mt-1.5">Live indoor temperature &amp; humidity</p>
                  </div>
                  <div className="w-10 h-10 rounded-xl bg-sky-50 border border-sky-100 flex items-center justify-center">
                    <Thermometer className="w-5 h-5 text-sky-600" aria-hidden="true" />
                  </div>
                </header>

                <div className="grid grid-cols-2 gap-3">
                  <div className="p-3.5 rounded-xl bg-amber-50/50 border border-amber-100">
                    <div className="flex items-center justify-between text-xs font-semibold text-amber-700 mb-1">
                      <span>Temperature</span>
                      <Thermometer className="w-3.5 h-3.5" aria-hidden="true" />
                    </div>
                    <div className="flex items-baseline gap-1">
                      <span className="text-3xl font-extrabold font-mono tabular-nums text-slate-900">
                        {roomState.temperature.toFixed(1)}
                      </span>
                      <span className="text-xs font-semibold text-slate-500">°C</span>
                    </div>
                  </div>

                  <div className="p-3.5 rounded-xl bg-sky-50/50 border border-sky-100">
                    <div className="flex items-center justify-between text-xs font-semibold text-sky-700 mb-1">
                      <span>Humidity</span>
                      <Droplets className="w-3.5 h-3.5" aria-hidden="true" />
                    </div>
                    <div className="flex items-baseline gap-1">
                      <span className="text-3xl font-extrabold font-mono tabular-nums text-slate-900">
                        {roomState.humidity.toFixed(0)}
                      </span>
                      <span className="text-xs font-semibold text-slate-500">%</span>
                    </div>
                  </div>
                </div>

                <footer className="text-xs text-slate-500 flex justify-between items-center border-t border-slate-100 pt-2.5">
                  <span>Indoor Environment</span>
                  <span className="font-semibold text-emerald-600">
                    {roomState.temperature >= 20 && roomState.temperature <= 27
                      ? 'Comfortable'
                      : roomState.temperature < 20
                        ? 'Cool Room'
                        : 'Warm Room'}
                  </span>
                </footer>
              </article>

              {/* 2. AIR QUALITY & SMOKE SAFETY */}
              <article
                className={`bg-white rounded-2xl p-5 border shadow-sm flex flex-col justify-between gap-4 transition-all ${
                  roomState.smokeAlert ? 'border-red-400 ring-2 ring-red-100' : 'border-slate-200/90'
                }`}
              >
                <header className="flex items-center justify-between">
                  <div>
                    <span
                      className={`text-xs font-bold uppercase tracking-wider px-2.5 py-1 rounded-lg border ${
                        roomState.smokeAlert
                          ? 'bg-red-50 text-red-700 border-red-200'
                          : 'bg-emerald-50 text-emerald-700 border-emerald-200/70'
                      }`}
                    >
                      Air &amp; Smoke Safety
                    </span>
                    <p className="text-xs text-slate-500 mt-1.5">Automatic room smoke detection (Alarm at 90%)</p>
                  </div>
                  <div
                    className={`w-10 h-10 rounded-xl border flex items-center justify-center ${
                      roomState.smokeAlert
                        ? 'bg-red-50 border-red-200 text-red-600'
                        : 'bg-emerald-50 border-emerald-100 text-emerald-600'
                    }`}
                  >
                    <Flame className="w-5 h-5" aria-hidden="true" />
                  </div>
                </header>

                <div>
                  <div className="flex items-baseline justify-between mb-2">
                    <div className="flex items-baseline gap-2">
                      <span
                        className={`text-3xl font-extrabold font-mono tabular-nums ${
                          roomState.smokeAlert ? 'text-red-600' : 'text-slate-900'
                        }`}
                      >
                        {roomState.smokePercent}%
                      </span>
                      <span className="text-xs text-slate-500">Air Index</span>
                    </div>
                    <span
                      className={`text-xs font-bold px-2.5 py-0.5 rounded-full ${
                        roomState.smokeAlert ? 'bg-red-100 text-red-700' : 'bg-emerald-100 text-emerald-700'
                      }`}
                    >
                      {roomState.smokeAlert ? 'SMOKE ALERT' : 'SAFE AIR'}
                    </span>
                  </div>

                  <div className="w-full h-2.5 bg-slate-100 rounded-full overflow-hidden">
                    <div
                      className={`h-full rounded-full transition-all duration-300 ${
                        roomState.smokeAlert
                          ? 'bg-red-500'
                          : roomState.smokePercent >= 75
                            ? 'bg-amber-400'
                            : 'bg-emerald-500'
                      }`}
                      style={{ width: `${Math.max(4, roomState.smokePercent)}%` }}
                    />
                  </div>
                </div>

                <footer className="flex items-center justify-between gap-2 border-t border-slate-100 pt-2.5">
                  <button
                    type="button"
                    onClick={() => controlBuzzer('buzzer_test')}
                    disabled={busyCommand === 'buzzer_buzzer_test'}
                    className="min-h-[38px] px-3.5 py-1.5 rounded-xl text-xs font-semibold bg-slate-100 hover:bg-slate-200/80 text-slate-700 transition-colors"
                  >
                    Test Alarm Sound
                  </button>
                  <button
                    type="button"
                    onClick={() => controlBuzzer('buzzer_mute', { muted: !roomState.buzzerMuted })}
                    className={`min-h-[38px] px-3.5 py-1.5 rounded-xl text-xs font-semibold border transition-colors ${
                      roomState.buzzerMuted
                        ? 'bg-amber-50 text-amber-800 border-amber-200'
                        : 'bg-white text-slate-600 border-slate-200 hover:bg-slate-50'
                    }`}
                  >
                    {roomState.buzzerMuted ? 'Alarm Muted' : 'Mute Alarm'}
                  </button>
                </footer>
              </article>

              {/* 3. ROOM LIGHTING (ON / OFF + CHANGE BRIGHTNESS TOGGLE) */}
              <article
                className={`bg-white rounded-2xl p-5 border shadow-sm flex flex-col justify-between gap-4 transition-all ${
                  roomState.lightOn ? 'border-amber-300 ring-2 ring-amber-100/80' : 'border-slate-200/90'
                }`}
              >
                <header className="flex items-center justify-between">
                  <div>
                    <span className="text-xs font-bold uppercase tracking-wider text-amber-800 bg-amber-50 px-2.5 py-1 rounded-lg border border-amber-200/80">
                      Room Lighting
                    </span>
                    <p className="text-xs text-slate-500 mt-1.5">
                      Turn room lamp on/off or switch brightness intensity
                    </p>
                  </div>
                  <div
                    className={`w-10 h-10 rounded-xl border flex items-center justify-center ${
                      roomState.lightOn
                        ? 'bg-amber-400 text-amber-950 border-amber-300'
                        : 'bg-slate-100 text-slate-400 border-slate-200'
                    }`}
                  >
                    <Lightbulb className="w-5 h-5" aria-hidden="true" />
                  </div>
                </header>

                <div className="grid grid-cols-2 gap-3">
                  <button
                    type="button"
                    onClick={() => controlLight(roomState.lightOn ? 'light_off' : 'light_on')}
                    className={`min-h-[58px] rounded-xl px-4 py-3 border font-bold text-sm transition-all active:scale-[0.98] flex items-center justify-center gap-2 ${
                      roomState.lightOn
                        ? 'bg-slate-900 text-white border-slate-900 hover:bg-slate-800'
                        : 'bg-amber-500 text-white border-amber-500 hover:bg-amber-600 shadow-xs'
                    }`}
                  >
                    <Power className="w-4 h-4" aria-hidden="true" />
                    <span>{roomState.lightOn ? 'Turn Off' : 'Turn On'}</span>
                  </button>

                  <button
                    type="button"
                    onClick={() => controlLight('light_next')}
                    className="min-h-[58px] rounded-xl px-4 py-3 border border-amber-300 bg-amber-50 hover:bg-amber-100/80 text-amber-950 font-bold text-sm transition-all active:scale-[0.98] flex items-center justify-center gap-2"
                  >
                    <RefreshCw className="w-4 h-4 text-amber-700" aria-hidden="true" />
                    <span>Change Brightness</span>
                  </button>
                </div>

                <footer className="text-xs text-slate-500 flex items-center justify-between border-t border-slate-100 pt-2.5">
                  <span>
                    Status:{' '}
                    <strong className={roomState.lightOn ? 'text-amber-700' : 'text-slate-700'}>
                      {roomState.lightOn ? 'Lights ON' : 'Lights OFF'}
                    </strong>
                  </span>
                  <span>3-Stage Intensity Bulb</span>
                </footer>
              </article>
            </div>

            {/* ROW 2: TELEVISION & APPLIANCE REMOTE CONTROL */}
            <div className="grid grid-cols-1 xl:grid-cols-12 gap-5">
              {/* LEFT (7 cols): TELEVISION REMOTE & SAVED APPLIANCE BUTTONS */}
              <section className="xl:col-span-7 bg-white rounded-2xl p-6 border border-slate-200/90 shadow-sm flex flex-col gap-6">
                <div className="flex flex-wrap items-center justify-between gap-3 border-b border-slate-100 pb-4">
                  <div className="flex items-center gap-3">
                    <div className="w-11 h-11 rounded-xl bg-indigo-50 border border-indigo-100 flex items-center justify-center">
                      <Tv className="w-5 h-5 text-indigo-600" aria-hidden="true" />
                    </div>
                    <div>
                      <h2 className="text-base md:text-lg font-bold text-slate-900">
                        Television &amp; Room Appliances
                      </h2>
                      <p className="text-xs text-slate-500">
                        Control the room television and any saved appliance remotes from your bed
                      </p>
                    </div>
                  </div>

                  <span className="px-3 py-1.5 rounded-xl bg-slate-50 border border-slate-200 text-xs text-slate-600">
                    Last Action: <strong className="text-indigo-700">{cleanActionLabel(roomState.lastIrCommand)}</strong>
                  </span>
                </div>

                {/* Clean TV Remote Control Pad */}
                <div className="grid grid-cols-1 md:grid-cols-3 gap-4 items-stretch">
                  {/* Power & Mute */}
                  <div className="flex flex-col gap-3 justify-between bg-slate-50/80 p-4 rounded-2xl border border-slate-200/70">
                    <span className="text-[11px] font-bold uppercase tracking-wider text-slate-400 text-center">
                      Power &amp; Audio
                    </span>
                    <button
                      type="button"
                      onClick={() => sendTvCommand('power')}
                      disabled={busyCommand === 'tv_power'}
                      className="min-h-[56px] rounded-xl bg-red-600 hover:bg-red-700 text-white font-bold text-sm shadow-xs transition-all active:scale-[0.98] flex items-center justify-center gap-2"
                    >
                      <Power className="w-5 h-5" aria-hidden="true" />
                      <span>TV Power</span>
                    </button>

                    <button
                      type="button"
                      onClick={() => sendTvCommand('mute')}
                      disabled={busyCommand === 'tv_mute'}
                      className="min-h-[52px] rounded-xl bg-white hover:bg-slate-100 text-slate-700 border border-slate-200 font-semibold text-sm transition-all active:scale-[0.98] flex items-center justify-center gap-2"
                    >
                      <VolumeX className="w-4 h-4 text-slate-500" aria-hidden="true" />
                      <span>Mute Sound</span>
                    </button>
                  </div>

                  {/* Volume Rocker */}
                  <div className="flex flex-col gap-3 justify-between bg-slate-50/80 p-4 rounded-2xl border border-slate-200/70">
                    <span className="text-[11px] font-bold uppercase tracking-wider text-slate-400 text-center">
                      Volume
                    </span>
                    <button
                      type="button"
                      onClick={() => sendTvCommand('vol_up')}
                      disabled={busyCommand === 'tv_vol_up'}
                      className="min-h-[54px] rounded-xl bg-indigo-600 hover:bg-indigo-700 text-white font-bold text-sm transition-all active:scale-[0.98] flex items-center justify-center gap-2"
                    >
                      <ChevronUp className="w-5 h-5" aria-hidden="true" />
                      <span>Volume +</span>
                    </button>

                    <button
                      type="button"
                      onClick={() => sendTvCommand('vol_down')}
                      disabled={busyCommand === 'tv_vol_down'}
                      className="min-h-[54px] rounded-xl bg-white hover:bg-indigo-50 text-indigo-700 border border-indigo-200 font-bold text-sm transition-all active:scale-[0.98] flex items-center justify-center gap-2"
                    >
                      <ChevronDown className="w-5 h-5" aria-hidden="true" />
                      <span>Volume −</span>
                    </button>
                  </div>

                  {/* Channel Rocker */}
                  <div className="flex flex-col gap-3 justify-between bg-slate-50/80 p-4 rounded-2xl border border-slate-200/70">
                    <span className="text-[11px] font-bold uppercase tracking-wider text-slate-400 text-center">
                      Channels
                    </span>
                    <button
                      type="button"
                      onClick={() => sendTvCommand('ch_up')}
                      disabled={busyCommand === 'tv_ch_up'}
                      className="min-h-[54px] rounded-xl bg-emerald-600 hover:bg-emerald-700 text-white font-bold text-sm transition-all active:scale-[0.98] flex items-center justify-center gap-2"
                    >
                      <ChevronUp className="w-5 h-5" aria-hidden="true" />
                      <span>Channel +</span>
                    </button>

                    <button
                      type="button"
                      onClick={() => sendTvCommand('ch_down')}
                      disabled={busyCommand === 'tv_ch_down'}
                      className="min-h-[54px] rounded-xl bg-white hover:bg-emerald-50 text-emerald-700 border border-emerald-200 font-bold text-sm transition-all active:scale-[0.98] flex items-center justify-center gap-2"
                    >
                      <ChevronDown className="w-5 h-5" aria-hidden="true" />
                      <span>Channel −</span>
                    </button>
                  </div>
                </div>

                {/* Saved Appliance Buttons */}
                <div className="border-t border-slate-100 pt-4 flex flex-col gap-3">
                  <div className="flex flex-wrap items-center justify-between gap-2">
                    <h3 className="text-sm font-bold text-slate-800">My Saved Appliance Buttons</h3>

                    <div className="flex items-center gap-1.5 flex-wrap">
                      {(
                        [
                          { id: 'all', label: 'All' },
                          { id: 'fan', label: 'Fan' },
                          { id: 'tv', label: 'TV' },
                          { id: 'ac', label: 'AC' },
                          { id: 'custom', label: 'Other' }
                        ] as const
                      ).map(tab => (
                        <button
                          key={tab.id}
                          type="button"
                          onClick={() => setSelectedCategoryFilter(tab.id)}
                          className={`px-2.5 py-1 rounded-lg text-xs font-semibold transition-colors ${
                            selectedCategoryFilter === tab.id
                              ? 'bg-indigo-600 text-white'
                              : 'bg-slate-100 text-slate-600 hover:bg-slate-200/80'
                          }`}
                        >
                          {tab.label}
                        </button>
                      ))}
                    </div>
                  </div>

                  {filteredSavedButtons.length === 0 ? (
                    <div className="rounded-xl border border-dashed border-slate-300 bg-slate-50/60 p-5 text-center text-xs text-slate-500">
                      No custom appliance buttons saved yet. Use &ldquo;Add New Remote Button&rdquo; on the right to copy
                      any Fan, AC, or Television remote button in two quick steps.
                    </div>
                  ) : (
                    <div className="grid grid-cols-1 sm:grid-cols-2 md:grid-cols-3 gap-2.5">
                      {filteredSavedButtons.map(btn => (
                        <div
                          key={btn.id}
                          className="rounded-xl border border-slate-200 bg-slate-50/70 hover:border-indigo-300 hover:bg-white p-2.5 flex items-center justify-between gap-2 transition-all"
                        >
                          <button
                            type="button"
                            onClick={() =>
                              sendUniversalIr({
                                protocol: btn.protocol,
                                hexCode: btn.hexCode,
                                bits: btn.bits,
                                label: btn.label
                              })
                            }
                            className="flex-1 min-h-[44px] text-left flex items-center gap-2.5"
                          >
                            <div className="w-9 h-9 rounded-lg bg-white border border-slate-200 flex items-center justify-center shrink-0">
                              {getCategoryIcon(btn.category)}
                            </div>
                            <div className="min-w-0">
                              <p className="text-xs font-bold text-slate-800 truncate">{btn.label}</p>
                              <p className="text-[11px] text-slate-500 truncate">{CATEGORY_LABELS[btn.category]}</p>
                            </div>
                          </button>

                          <button
                            type="button"
                            onClick={() => removeSavedButton(btn.id)}
                            aria-label={`Remove ${btn.label}`}
                            className="min-h-[36px] min-w-[36px] rounded-lg text-slate-400 hover:text-red-600 hover:bg-red-50 flex items-center justify-center transition-colors"
                            title="Remove button"
                          >
                            <Trash2 className="w-4 h-4" aria-hidden="true" />
                          </button>
                        </div>
                      ))}
                    </div>
                  )}
                </div>
              </section>

              {/* RIGHT (5 cols): GUIDED 2-STEP "ADD NEW REMOTE BUTTON" WIZARD (ZERO HEX / PINS!) */}
              <section className="xl:col-span-5 bg-white rounded-2xl p-6 border border-slate-200/90 shadow-sm flex flex-col justify-between gap-5">
                <div className="space-y-5">
                  <div className="flex items-center gap-3">
                    <div className="w-11 h-11 rounded-xl bg-violet-50 border border-violet-100 flex items-center justify-center">
                      <Radio className="w-5 h-5 text-violet-600" aria-hidden="true" />
                    </div>
                    <div>
                      <h2 className="text-base md:text-lg font-bold text-slate-900">Add New Remote Button</h2>
                      <p className="text-xs text-slate-500">
                        Copy any Fan, AC, or Television remote button in 2 easy steps
                      </p>
                    </div>
                  </div>

                  {/* STEP 1: POINT & PRESS PHYSICAL REMOTE */}
                  <div
                    className={`rounded-2xl p-4 border transition-all ${
                      lastCapturedIr
                        ? 'bg-emerald-50/70 border-emerald-200'
                        : 'bg-slate-50/80 border-slate-200/80'
                    }`}
                  >
                    <div className="flex items-center justify-between mb-1.5">
                      <span className="text-xs font-bold uppercase tracking-wider text-indigo-700">
                        Step 1 • Capture Signal from Remote
                      </span>
                      {lastCapturedIr && (
                        <button
                          type="button"
                          onClick={clearLastCapturedIr}
                          className="text-xs font-semibold text-slate-500 hover:text-slate-800 flex items-center gap-1"
                        >
                          <RotateCcw className="w-3 h-3" aria-hidden="true" />
                          <span>Scan Again</span>
                        </button>
                      )}
                    </div>

                    {lastCapturedIr ? (
                      <div className="flex flex-wrap items-center justify-between gap-3 pt-1">
                        <div className="flex items-center gap-2.5">
                          <CheckCircle className="w-5 h-5 text-emerald-600 shrink-0" aria-hidden="true" />
                          <div>
                            <p className="text-sm font-bold text-emerald-900">Remote Signal Captured!</p>
                            <p className="text-xs text-emerald-700">
                              Ready to test or save as a button below.
                            </p>
                          </div>
                        </div>

                        <button
                          type="button"
                          onClick={handleTestCapturedSignal}
                          className="min-h-[38px] px-3.5 py-1.5 rounded-xl bg-white hover:bg-emerald-100/60 text-emerald-800 border border-emerald-300 text-xs font-bold transition-colors flex items-center gap-1.5"
                        >
                          <Send className="w-3.5 h-3.5" aria-hidden="true" />
                          <span>Test Signal</span>
                        </button>
                      </div>
                    ) : (
                      <div className="flex items-start gap-2.5 pt-1">
                        <span className="w-2.5 h-2.5 rounded-full bg-indigo-500 animate-ping mt-1.5 shrink-0" />
                        <p className="text-xs text-slate-600 leading-relaxed">
                          Point your physical remote toward the room receiver and press the button you want to copy
                          (for example, <strong>Fan Power</strong> or <strong>Fan Speed</strong>).
                        </p>
                      </div>
                    )}
                  </div>

                  {/* STEP 2: NAME & SAVE BUTTON */}
                  <form onSubmit={handleSaveCapturedButton} className="space-y-4">
                    <span className="block text-xs font-bold uppercase tracking-wider text-indigo-700">
                      Step 2 • Choose Appliance &amp; Button Name
                    </span>

                    <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                      <div>
                        <label htmlFor="ir-category" className="block text-xs font-semibold text-slate-700 mb-1">
                          Appliance Type
                        </label>
                        <select
                          id="ir-category"
                          value={irCategory}
                          onChange={e => setIrCategory(e.target.value as IrDeviceCategory)}
                          className="w-full min-h-[44px] px-3 py-2 text-sm bg-slate-50 border border-slate-200 rounded-xl focus:outline-none focus:ring-2 focus:ring-indigo-500"
                        >
                          <option value="fan">Fan</option>
                          <option value="tv">Television</option>
                          <option value="ac">Air Conditioner</option>
                          <option value="custom">Other Appliance</option>
                        </select>
                      </div>

                      <div>
                        <label htmlFor="ir-label" className="block text-xs font-semibold text-slate-700 mb-1">
                          Button Name
                        </label>
                        <input
                          id="ir-label"
                          type="text"
                          required
                          placeholder="e.g. Fan Power / Fan Speed"
                          value={irLabel}
                          onChange={e => setIrLabel(e.target.value)}
                          className="w-full min-h-[44px] px-3 py-2 text-sm bg-slate-50 border border-slate-200 rounded-xl focus:outline-none focus:ring-2 focus:ring-indigo-500"
                        />
                      </div>
                    </div>

                    {irFeedback && (
                      <p className="text-xs font-semibold text-emerald-700 bg-emerald-50 border border-emerald-200 rounded-xl px-3 py-2">
                        {irFeedback}
                      </p>
                    )}

                    <button
                      type="submit"
                      disabled={!lastCapturedIr || !irLabel.trim()}
                      className="w-full min-h-[48px] px-4 py-2.5 rounded-xl bg-indigo-600 hover:bg-indigo-700 text-white font-bold text-sm transition-colors disabled:opacity-40 disabled:cursor-not-allowed flex items-center justify-center gap-2 shadow-xs"
                    >
                      <Plus className="w-4 h-4" aria-hidden="true" />
                      <span>
                        {lastCapturedIr ? 'Save Button to My Remote' : 'Press a Remote Button in Step 1 First'}
                      </span>
                    </button>
                  </form>
                </div>
              </section>
            </div>
          </div>
        )}
      </div>

      {/* 4. PERSISTENT BEDSIDE FOOTER */}
      <footer className="grid grid-cols-1 md:grid-cols-2 gap-4">
        {/* QUICK ROOM LAMP SHORTCUT */}
        <div
          className={`min-h-[72px] rounded-2xl p-4 flex items-center justify-between gap-3 border transition-all duration-200 shadow-sm ${
            roomState.lightOn
              ? 'bg-amber-50 text-amber-950 border-amber-300 ring-2 ring-amber-200/70'
              : 'bg-white text-slate-800 border-slate-200/90 hover:border-indigo-300'
          }`}
        >
          <button
            type="button"
            onClick={() => controlLight(roomState.lightOn ? 'light_next' : 'light_on')}
            className="flex-1 flex items-center gap-3.5 text-left min-h-[48px]"
          >
            <div
              className={`p-3 rounded-xl border shrink-0 ${
                roomState.lightOn
                  ? 'bg-amber-400 text-amber-950 border-amber-300 shadow-xs'
                  : 'bg-slate-100 text-slate-500 border-slate-200/80'
              }`}
            >
              <Lightbulb className="w-6 h-6" aria-hidden="true" />
            </div>
            <div>
              <p className="text-sm md:text-base font-bold">
                {roomState.lightOn ? 'Room Lighting is ON' : 'Room Lighting is OFF'}
              </p>
              <p className="text-xs text-slate-500">
                {roomState.lightOn
                  ? 'Tap here to switch brightness intensity'
                  : 'Tap to turn on room illumination'}
              </p>
            </div>
          </button>

          {roomState.lightOn ? (
            <button
              type="button"
              onClick={() => controlLight('light_off')}
              className="min-h-[44px] px-3.5 py-2 rounded-xl text-xs font-bold uppercase bg-amber-900 text-amber-100 hover:bg-amber-950 transition-colors shrink-0"
            >
              Turn Off
            </button>
          ) : (
            <button
              type="button"
              onClick={() => controlLight('light_on')}
              className="min-h-[44px] px-3.5 py-2 rounded-xl text-xs font-bold uppercase bg-slate-100 hover:bg-slate-200 text-slate-700 border border-slate-200 transition-colors shrink-0"
            >
              Turn On
            </button>
          )}
        </div>

        {/* PERSISTENT EMERGENCY NURSE CALL BUTTON */}
        <button
          type="button"
          onClick={() => setNurseCallActive(!nurseCallActive)}
          className={`min-h-[72px] rounded-2xl p-4 flex items-center justify-between border transition-all duration-200 shadow-sm active:scale-[0.99] ${
            nurseCallActive
              ? 'bg-red-600 text-white border-red-600 ring-4 ring-red-200'
              : 'bg-white text-slate-800 border-slate-200/90 hover:border-red-300 hover:bg-red-50/30'
          }`}
        >
          <div className="flex items-center gap-3.5">
            <div
              className={`p-3 rounded-xl border ${
                nurseCallActive ? 'bg-white text-red-600 border-white' : 'bg-red-50 text-red-600 border-red-100'
              }`}
            >
              {nurseCallActive ? (
                <CheckCircle className="w-6 h-6" aria-hidden="true" />
              ) : (
                <Bell className="w-6 h-6" aria-hidden="true" />
              )}
            </div>
            <div className="text-left">
              <p className="text-sm md:text-base font-bold">
                {nurseCallActive ? 'Nurse Alerted — Help is on the way' : 'Emergency Call Nurse'}
              </p>
              <p className={`text-xs ${nurseCallActive ? 'text-red-100' : 'text-slate-500'}`}>
                {nurseCallActive
                  ? 'Alert active at nursing station. Tap again to cancel.'
                  : 'Immediate bedside nursing assistance'}
              </p>
            </div>
          </div>
          <span
            className={`px-3.5 py-2 rounded-xl text-xs font-bold tracking-wide uppercase ${
              nurseCallActive ? 'bg-white text-red-600' : 'bg-red-50 text-red-600 border border-red-200'
            }`}
          >
            {nurseCallActive ? 'Sent' : 'Call Nurse'}
          </span>
        </button>
      </footer>
    </div>
  );
};

export default PatientSmartRoomTablet;
