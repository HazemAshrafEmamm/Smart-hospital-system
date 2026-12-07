import { useState, useEffect } from 'react';
import * as signalR from '@microsoft/signalr';

export interface ParkingSlot {
  id: number;
  slotNumber: string;
  isOccupied: boolean;
  lastUpdated: string;
}

export interface AttendanceLog {
  id: number;
  userId: number;
  fullName: string;
  role: string;
  method: string;
  checkIn: string;
  checkOut: string | null;
}

export interface PpeLog {
  id: number;
  maskDetected: boolean;
  accessDecision: string;
  cameraLocation: string;
  detectedAt: string;
}

export const useSecurity = () => {
  const [parkingSlots, setParkingSlots] = useState<ParkingSlot[]>([]);
  const [attendanceLogs, setAttendanceLogs] = useState<AttendanceLog[]>([]);
  const [ppeLogs, setPpeLogs] = useState<PpeLog[]>([]);
  const [connectionState, setConnectionState] = useState<string>('Disconnected');

  useEffect(() => {
    // Request Notification permission if supported
    if ('Notification' in window && Notification.permission === 'default') {
      Notification.requestPermission();
    }

    const backendUrl = import.meta.env.VITE_API_URL || 'http://localhost:5100/api';
    const hubUrl = backendUrl.replace('/api', '/hubs/security');

    const connection = new signalR.HubConnectionBuilder()
      .withUrl(hubUrl)
      .withAutomaticReconnect()
      .build();

    connection.on('ReceiveParkingUpdate', (payload: ParkingSlot) => {
      setParkingSlots(prev => {
        const index = prev.findIndex(p => p.slotNumber === payload.slotNumber);
        if (index >= 0) {
          const newArray = [...prev];
          newArray[index] = payload;
          return newArray;
        }
        return [...prev, payload].sort((a, b) => a.slotNumber.localeCompare(b.slotNumber));
      });
    });

    connection.on('ReceiveAttendanceLog', (payload: AttendanceLog) => {
      setAttendanceLogs(prev => {
        const index = prev.findIndex(p => p.id === payload.id);
        if (index >= 0) {
          const updatedLogs = [...prev];
          updatedLogs[index] = payload;
          return updatedLogs;
        }
        return [payload, ...prev].slice(0, 50);
      });
      
      // Notify Admin
      if ('Notification' in window && Notification.permission === 'granted') {
        new Notification('Staff Attendance Update', {
          body: `${payload.fullName} (${payload.role}) ${payload.checkOut ? 'checked out' : 'checked in'} via ${payload.method}`,
        });
      }
    });

    connection.on('ReceivePpeLog', (payload: PpeLog) => {
      setPpeLogs(prev => [payload, ...prev].slice(0, 50));
      
      if (payload.accessDecision === 'Denied') {
        if ('Notification' in window && Notification.permission === 'granted') {
          new Notification('PPE Violation', {
            body: `Access Denied at ${payload.cameraLocation}: No Mask Detected!`,
          });
        }
      }
    });

    const startConnection = async () => {
      try {
        await connection.start();
        setConnectionState('Connected');
      } catch (err) {
        setConnectionState('Failed');
        console.error('SignalR SecurityHub Connection Error: ', err);
      }
    };

    startConnection();

    connection.onclose(() => setConnectionState('Disconnected'));
    connection.onreconnecting(() => setConnectionState('Reconnecting'));
    connection.onreconnected(() => setConnectionState('Connected'));

    return () => {
      connection.stop();
    };
  }, []);

  return { parkingSlots, setParkingSlots, attendanceLogs, setAttendanceLogs, ppeLogs, setPpeLogs, connectionState };
};
