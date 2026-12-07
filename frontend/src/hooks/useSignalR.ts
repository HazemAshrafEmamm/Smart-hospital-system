import { useEffect, useState, useRef } from 'react';
import * as signalR from '@microsoft/signalr';

const API_BASE_URL = 'http://localhost:5100/hubs';

export const useSignalR = () => {
  const [alerts, setAlerts] = useState<string[]>([]);
  const [fireAlertActive, setFireAlertActive] = useState<boolean>(false);
  const [nurseCalls, setNurseCalls] = useState<{ roomNumber: string, patientName: string, time: string }[]>([]);
  
  // Connections
  const alertHubConnection = useRef<signalR.HubConnection | null>(null);
  const nurseCallHubConnection = useRef<signalR.HubConnection | null>(null);

  useEffect(() => {
    // 1. Alert Hub
    alertHubConnection.current = new signalR.HubConnectionBuilder()
      .withUrl(`${API_BASE_URL}/alerts`)
      .withAutomaticReconnect()
      .build();

    alertHubConnection.current.start()
      .then(() => {
        console.log("Connected to Alert Hub");
        
        alertHubConnection.current?.on("ReceiveFireAlert", (location: string, status: string) => {
          if (status.toLowerCase() === 'active') {
            setFireAlertActive(true);
            setAlerts(prev => [...prev, `FIRE DETECTED at ${location}`]);
          } else {
            setFireAlertActive(false);
          }
        });

        alertHubConnection.current?.on("ReceiveSecurityAlert", (msg: string) => {
          setAlerts(prev => [...prev, msg]);
        });
      })
      .catch(err => console.error("Error connecting to Alert Hub", err));

    // 2. Nurse Call Hub
    nurseCallHubConnection.current = new signalR.HubConnectionBuilder()
      .withUrl(`${API_BASE_URL}/nurse-call`)
      .withAutomaticReconnect()
      .build();

    nurseCallHubConnection.current.start()
      .then(() => {
        console.log("Connected to Nurse Call Hub");
        
        nurseCallHubConnection.current?.on("ReceiveNurseCall", (roomNumber: string, patientName: string) => {
          setNurseCalls(prev => [...prev, {
            roomNumber,
            patientName,
            time: new Date().toLocaleTimeString()
          }]);
        });
      })
      .catch(err => console.error("Error connecting to Nurse Call Hub", err));

    return () => {
      alertHubConnection.current?.stop();
      nurseCallHubConnection.current?.stop();
    };
  }, []);

  const dismissNurseCall = (index: number) => {
    setNurseCalls(prev => prev.filter((_, i) => i !== index));
  };
  
  const dismissAlert = (index: number) => {
    setAlerts(prev => prev.filter((_, i) => i !== index));
  };

  return {
    alerts,
    fireAlertActive,
    nurseCalls,
    dismissNurseCall,
    dismissAlert
  };
};
