import { useState, useEffect, useRef } from 'react';
import * as signalR from '@microsoft/signalr';

export interface VitalSignPayload {
  patientId: number;
  roomId: string;
  heartRate: number;
  spO2: number;
  oxygenLevel: number; // for backwards compatibility
  temperature: number;
  glucose?: number | null;
  ecgPattern: string;
  isCritical: boolean;
  timestamp: string;
  isOffline?: boolean;
  lastReceivedAt?: number;
}

export interface EcgPayload {
  patientId: number;
  samples: number[];
  timestamp: string;
}

export const useVitals = () => {
  const [vitalsData, setVitalsData] = useState<Record<string, VitalSignPayload>>({});
  const [latestEcg, setLatestEcg] = useState<Record<number, EcgPayload>>({});
  const [connectionState, setConnectionState] = useState<string>('Disconnected');
  const vitalsRef = useRef<Record<string, VitalSignPayload>>({});

  // Keep ref synchronized for watchdog timer check
  useEffect(() => {
    vitalsRef.current = vitalsData;
  }, [vitalsData]);

  // Watchdog timer: checks every 1 second if data is older than 5 seconds
  useEffect(() => {
    const watchdogInterval = setInterval(() => {
      const now = Date.now();
      let hasChanges = false;
      const updated = { ...vitalsRef.current };

      Object.keys(updated).forEach(key => {
        const item = updated[key];
        if (item && item.lastReceivedAt && !item.isOffline) {
          if (now - item.lastReceivedAt > 5000) {
            // Mark sensor as offline!
            updated[key] = {
              ...item,
              isOffline: true,
              ecgPattern: 'SENSOR OFFLINE / LEADS OFF'
            };
            hasChanges = true;
          }
        }
      });

      if (hasChanges) {
        setVitalsData(updated);
      }
    }, 1000);

    return () => clearInterval(watchdogInterval);
  }, []);

  useEffect(() => {
    // Request Notification permission if supported
    if ('Notification' in window && Notification.permission === 'default') {
      Notification.requestPermission();
    }

    const backendUrl = import.meta.env.VITE_API_URL || 'http://localhost:5100/api';
    const hubUrl = backendUrl.replace('/api', '/hubs/vitals');

    const connection = new signalR.HubConnectionBuilder()
      .withUrl(hubUrl)
      .withAutomaticReconnect()
      .configureLogging(signalR.LogLevel.Warning)
      .build();

    // 1. Listen for standard Vitals (1 Hz)
    connection.on('ReceiveVitals', (raw: any) => {
      const payload: VitalSignPayload = {
        patientId: raw.patientId ?? (parseInt(raw.roomId) || 1),
        roomId: raw.roomId ? String(raw.roomId) : (raw.patientId ? String(raw.patientId) : '101'),
        heartRate: raw.heartRate ?? 0,
        spO2: raw.spO2 ?? raw.oxygenLevel ?? 0,
        oxygenLevel: raw.spO2 ?? raw.oxygenLevel ?? 0,
        temperature: raw.temperature ?? 37.0,
        glucose: raw.glucose ?? null,
        ecgPattern: raw.ecgPattern ?? 'Normal',
        isCritical: !!raw.isCritical,
        timestamp: raw.timestamp || new Date().toISOString(),
        isOffline: false,
        lastReceivedAt: Date.now()
      };

      setVitalsData(prev => {
        // Critical alert notification if needed
        const prevData = prev[payload.roomId] || prev[String(payload.patientId)];
        if (payload.isCritical && (!prevData || !prevData.isCritical)) {
          if ('Notification' in window && Notification.permission === 'granted') {
            new Notification('CRITICAL VITALS ALERT', {
              body: `Patient ${payload.patientId} (Room ${payload.roomId}): ${payload.ecgPattern}! HR: ${payload.heartRate} | SpO2: ${payload.spO2}%`,
              icon: '/vite.svg'
            });
          }
        }

        return {
          ...prev,
          [payload.roomId]: payload,
          [String(payload.patientId)]: payload
        };
      });
    });

    // 2. Listen for high-speed ECG waves (batches every 200ms)
    connection.on('ReceiveEcg', (raw: any) => {
      const ecgPayload: EcgPayload = {
        patientId: raw.patientId ?? 1,
        samples: Array.isArray(raw.samples) ? raw.samples : [],
        timestamp: raw.timestamp || new Date().toISOString()
      };

      setLatestEcg(prev => ({
        ...prev,
        [ecgPayload.patientId]: ecgPayload
      }));
    });

    const startConnection = async () => {
      try {
        setConnectionState('Connecting...');
        await connection.start();
        setConnectionState('Connected');
      } catch (err) {
        console.error('SignalR Connection Error: ', err);
        setConnectionState('Error');
      }
    };

    connection.onreconnecting(() => setConnectionState('Reconnecting...'));
    connection.onreconnected(() => setConnectionState('Connected'));
    connection.onclose(() => setConnectionState('Disconnected'));

    startConnection();

    return () => {
      connection.stop();
    };
  }, []);

  return { vitalsData, latestEcg, connectionState };
};
