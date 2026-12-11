import { useState, useEffect, useCallback } from 'react';
import * as signalR from '@microsoft/signalr';
import axiosInstance from '../api/axiosInstance';

export interface SmartRoomTelemetry {
  roomId: string;
  temperature: number;
  humidity: number;
  dhtValid: boolean;
  smokeRaw: number;
  smokePercent: number;
  smokeThreshold: number;
  smokeAlert: boolean;
  buzzerMuted: boolean;
  lightOn: boolean;
  lightLevel: number;
  lastIrCommand: string;
  isOnline: boolean;
  timestamp: string;
}

export interface CapturedIrSignal {
  roomId: string;
  protocol: string;
  hexCode: string;
  bits: number;
  capturedAt: string;
}

export type IrDeviceCategory = 'fan' | 'tv' | 'ac' | 'custom';

export interface SavedIrButton {
  id: string;
  category: IrDeviceCategory;
  label: string;
  protocol: string;
  hexCode: string;
  bits: number;
}

const DEFAULT_TELEMETRY = (roomId: string): SmartRoomTelemetry => ({
  roomId,
  temperature: 24.0,
  humidity: 45.0,
  dhtValid: false,
  smokeRaw: 0,
  smokePercent: 0,
  smokeThreshold: 921,
  smokeAlert: false,
  buzzerMuted: false,
  lightOn: false,
  lightLevel: 0,
  lastIrCommand: 'Ready',
  isOnline: false,
  timestamp: new Date().toISOString()
});

export const useSmartRoom = (roomId: string = '101') => {
  const storageKey = `smart_room_custom_ir_${roomId}`;

  const [roomState, setRoomState] = useState<SmartRoomTelemetry>(() => DEFAULT_TELEMETRY(roomId));
  const [lastCapturedIr, setLastCapturedIr] = useState<CapturedIrSignal | null>(null);
  const [hubStatus, setHubStatus] = useState<string>('Disconnected');
  const [busyCommand, setBusyCommand] = useState<string | null>(null);

  const [savedButtons, setSavedButtons] = useState<SavedIrButton[]>(() => {
    try {
      const raw = localStorage.getItem(storageKey);
      if (raw) {
        const parsed = JSON.parse(raw);
        if (Array.isArray(parsed)) return parsed;
      }
    } catch {
      // Ignore corrupt storage
    }
    return [];
  });

  // Persist custom IR buttons locally
  useEffect(() => {
    try {
      localStorage.setItem(storageKey, JSON.stringify(savedButtons));
    } catch {
      // Ignore storage quota errors
    }
  }, [savedButtons, storageKey]);

  // Fetch initial cached state from Backend
  useEffect(() => {
    const loadInitial = async () => {
      try {
        const res = await axiosInstance.get(`/SmartRoom/${roomId}/state`);
        if (res.data?.telemetry) {
          setRoomState(res.data.telemetry);
        }
        if (res.data?.lastCapturedIr) {
          setLastCapturedIr(res.data.lastCapturedIr);
        }
      } catch {
        // Backend might still be starting
      }
    };
    loadInitial();
  }, [roomId]);

  // Real-time SignalR subscription (/hubs/smart-room)
  useEffect(() => {
    const backendUrl = import.meta.env.VITE_API_URL || 'http://localhost:5100/api';
    const hubUrl = backendUrl.replace('/api', '/hubs/smart-room');

    const connection = new signalR.HubConnectionBuilder()
      .withUrl(hubUrl)
      .withAutomaticReconnect()
      .configureLogging(signalR.LogLevel.Warning)
      .build();

    connection.on('ReceiveRoomTelemetry', (payload: SmartRoomTelemetry) => {
      if (!payload || (payload.roomId && String(payload.roomId) !== String(roomId))) return;
      setRoomState({
        ...payload,
        timestamp: payload.timestamp || new Date().toISOString()
      });
    });

    connection.on('ReceiveIrCaptured', (captured: CapturedIrSignal) => {
      if (!captured || (captured.roomId && String(captured.roomId) !== String(roomId))) return;
      setLastCapturedIr({
        ...captured,
        capturedAt: captured.capturedAt || new Date().toISOString()
      });
    });

    connection.onreconnecting(() => setHubStatus('Reconnecting...'));
    connection.onreconnected(() => setHubStatus('Connected'));
    connection.onclose(() => setHubStatus('Disconnected'));

    connection
      .start()
      .then(() => setHubStatus('Connected'))
      .catch(() => setHubStatus('Error'));

    return () => {
      connection.stop();
    };
  }, [roomId]);

  const sendTvCommand = useCallback(async (command: string) => {
    setBusyCommand(`tv_${command}`);
    try {
      await axiosInstance.post(`/SmartRoom/${roomId}/tv`, { command });
    } finally {
      setBusyCommand(null);
    }
  }, [roomId]);

  const sendUniversalIr = useCallback(async (params: {
    protocol: string;
    hexCode: string;
    bits: number;
    label: string;
  }) => {
    setBusyCommand(`ir_${params.hexCode}`);
    try {
      await axiosInstance.post(`/SmartRoom/${roomId}/ir/send`, params);
    } finally {
      setBusyCommand(null);
    }
  }, [roomId]);

  const controlLight = useCallback(async (
    action: 'light_on' | 'light_off' | 'light_toggle' | 'light_next' | 'light_level',
    level?: number
  ) => {
    setBusyCommand(`light_${action}_${level ?? ''}`);
    try {
      await axiosInstance.post(`/SmartRoom/${roomId}/light`, { action, level });
    } finally {
      setBusyCommand(null);
    }
  }, [roomId]);

  const controlBuzzer = useCallback(async (
    action: 'buzzer_mute' | 'buzzer_test' | 'set_smoke_threshold',
    options?: { muted?: boolean; threshold?: number }
  ) => {
    setBusyCommand(`buzzer_${action}`);
    try {
      await axiosInstance.post(`/SmartRoom/${roomId}/buzzer`, {
        action,
        muted: options?.muted,
        threshold: options?.threshold
      });
    } finally {
      setBusyCommand(null);
    }
  }, [roomId]);

  const addSavedButton = useCallback((btn: Omit<SavedIrButton, 'id'>) => {
    const cleanHex = btn.hexCode.trim().startsWith('0x') || btn.hexCode.trim().startsWith('0X')
      ? '0x' + btn.hexCode.trim().slice(2).toUpperCase()
      : '0x' + btn.hexCode.trim().toUpperCase();

    const newBtn: SavedIrButton = {
      ...btn,
      hexCode: cleanHex,
      protocol: btn.protocol.trim().toUpperCase() || 'NEC',
      bits: btn.bits > 0 ? btn.bits : 32,
      id: `${Date.now()}_${Math.random().toString(36).slice(2, 7)}`
    };
    setSavedButtons(prev => [newBtn, ...prev]);
  }, []);

  const removeSavedButton = useCallback((id: string) => {
    setSavedButtons(prev => prev.filter(b => b.id !== id));
  }, []);

  const clearLastCapturedIr = useCallback(() => {
    setLastCapturedIr(null);
  }, []);

  return {
    roomState,
    lastCapturedIr,
    clearLastCapturedIr,
    hubStatus,
    busyCommand,
    savedButtons,
    sendTvCommand,
    sendUniversalIr,
    controlLight,
    controlBuzzer,
    addSavedButton,
    removeSavedButton
  };
};
