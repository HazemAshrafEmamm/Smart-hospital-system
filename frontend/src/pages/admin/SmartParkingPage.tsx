import React, { useEffect, useState } from 'react';
import axiosInstance from '../../api/axiosInstance';
import { useSecurity } from '../../hooks/useSecurity';
import { Car, Camera, AlertCircle } from 'lucide-react';

const SmartParkingPage = () => {
  const { parkingSlots, setParkingSlots, connectionState } = useSecurity();
  const [isLoading, setIsLoading] = useState(true);

  // Default slots P1 to P5 in case the DB is empty on first run
  const allSlotNumbers = ['P1', 'P2', 'P3', 'P4', 'P5'];
  
  // Fill in missing slots from the API with dummy 'empty' ones for rendering the full map
  const displaySlots = allSlotNumbers.map(slotNum => {
    const existing = parkingSlots.find(p => p.slotNumber === slotNum);
    return existing || { id: 0, slotNumber: slotNum, isOccupied: false, lastUpdated: new Date().toISOString() };
  });

  const occupiedCount = displaySlots.filter(s => s.isOccupied).length;
  const freeCount = displaySlots.length - occupiedCount;
  const occupancyRate = (occupiedCount / displaySlots.length) * 100;

  useEffect(() => {
    const fetchInitialData = async () => {
      try {
        const parkingRes = await axiosInstance.get('/Security/parking');
        setParkingSlots(parkingRes.data);
      } catch (err) {
        console.error("Failed to load parking initial data", err);
      } finally {
        setIsLoading(false);
      }
    };
    fetchInitialData();
  }, [setParkingSlots]);

  const toggleSlotManual = async (slotNumber: string, currentlyOccupied: boolean) => {
    try {
      // Manual override by Admin directly calling the endpoint
      await axiosInstance.post('/Security/parking', {
        slotNumber: slotNumber,
        isOccupied: !currentlyOccupied
      });
      // State updates automatically via SignalR in useSecurity hook!
    } catch (err) {
      console.error("Manual override failed", err);
      alert("Failed to override slot status.");
    }
  };

  return (
    <div className="space-y-8">
      {/* HEADER */}
      <div className="flex justify-between items-center">
        <div>
          <h2 className="text-2xl font-bold text-slate-800">Smart Parking</h2>
          <p className="text-slate-500">AI-Powered Vision Camera Parking Monitor</p>
        </div>
        <div className="flex items-center space-x-2">
          <span className="text-sm text-slate-500 font-medium">Camera Feed Stream:</span>
          <span className={`px-3 py-1 rounded-full text-xs font-bold ${
            connectionState === 'Connected' ? 'bg-green-100 text-green-700' : 'bg-red-100 text-red-700'
          }`}>
            {connectionState}
          </span>
        </div>
      </div>

      {/* METRICS CARDS */}
      <div className="grid grid-cols-1 md:grid-cols-4 gap-6">
        <div className="card p-6 bg-indigo-50 border-indigo-100">
          <div className="text-indigo-600 font-bold mb-1">Total Capacity</div>
          <div className="text-4xl font-extrabold text-indigo-900">{displaySlots.length}</div>
        </div>
        <div className="card p-6 bg-green-50 border-green-100">
          <div className="text-green-600 font-bold mb-1">Available Slots</div>
          <div className="text-4xl font-extrabold text-green-900">{freeCount}</div>
        </div>
        <div className="card p-6 bg-red-50 border-red-100">
          <div className="text-red-600 font-bold mb-1">Occupied Slots</div>
          <div className="text-4xl font-extrabold text-red-900">{occupiedCount}</div>
        </div>
        <div className="card p-6 bg-blue-50 border-blue-100">
          <div className="text-blue-600 font-bold mb-1">Occupancy Rate</div>
          <div className="flex items-end space-x-2">
            <div className="text-4xl font-extrabold text-blue-900">{occupancyRate.toFixed(0)}%</div>
          </div>
        </div>
      </div>

      {/* PARKING LOT VISUALIZATION */}
      <div className="card overflow-hidden">
        <div className="p-4 border-b border-slate-200 flex justify-between items-center bg-slate-50">
          <div className="flex items-center">
            <Camera className="w-5 h-5 mr-2 text-indigo-600"/>
            <h3 className="font-bold text-lg text-slate-800">Live Parking Map</h3>
          </div>
          <div className="flex items-center text-xs font-medium text-slate-500 bg-white px-3 py-1.5 rounded-full border border-slate-200">
            <AlertCircle className="w-4 h-4 mr-1.5 text-amber-500" />
            Click any slot to manually override status
          </div>
        </div>
        
        <div className="p-8 bg-slate-800 rounded-b-xl flex flex-col items-center justify-center min-h-[400px] relative overflow-hidden">
          {/* Decorative street markings - Horizontal line in the middle */}
          <div className="absolute top-1/2 left-0 right-0 h-4 bg-yellow-400 opacity-20 transform -translate-y-1/2 border-y-4 border-dashed border-slate-800"></div>

          {isLoading ? (
            <div className="text-white animate-pulse">Loading AI Camera Data...</div>
          ) : (
            <div className="flex flex-nowrap justify-center gap-6 z-10 w-full max-w-5xl overflow-x-auto pb-4">
              {displaySlots.slice().reverse().map((slot) => (
                <button
                  key={slot.slotNumber}
                  onClick={() => toggleSlotManual(slot.slotNumber, slot.isOccupied)}
                  className={`
                    relative group transition-all duration-300 transform hover:scale-105
                    w-40 h-64 border-4 rounded-xl flex flex-col items-center justify-between p-4
                    ${slot.isOccupied 
                      ? 'border-red-500/50 bg-red-900/40 shadow-[0_0_20px_rgba(239,68,68,0.2)]' 
                      : 'border-green-500/50 bg-green-900/20 shadow-[0_0_20px_rgba(34,197,94,0.1)] hover:bg-green-800/40'
                    }
                  `}
                >
                  <div className={`text-2xl font-black ${slot.isOccupied ? 'text-red-400' : 'text-green-400'}`}>
                    {slot.slotNumber}
                  </div>
                  
                  <div className="flex-1 flex items-center justify-center w-full">
                    {slot.isOccupied ? (
                      <Car className="w-24 h-24 text-red-500 filter drop-shadow-lg" />
                    ) : (
                      <div className="text-green-500/30 text-sm font-bold tracking-widest uppercase rotate-90 whitespace-nowrap">
                        Empty Space
                      </div>
                    )}
                  </div>
                  
                  <div className={`text-xs font-bold px-3 py-1 rounded-full ${slot.isOccupied ? 'bg-red-500 text-white' : 'bg-green-500 text-white'}`}>
                    {slot.isOccupied ? 'FULL' : 'AVAILABLE'}
                  </div>

                  {/* Manual Override Tooltip */}
                  <div className="absolute inset-0 bg-black/60 rounded-lg flex items-center justify-center opacity-0 group-hover:opacity-100 transition-opacity duration-200">
                    <span className="text-white font-bold text-sm">Force {slot.isOccupied ? 'Empty' : 'Full'}</span>
                  </div>
                </button>
              ))}
            </div>
          )}
        </div>
      </div>
      
    </div>
  );
};

export default SmartParkingPage;
