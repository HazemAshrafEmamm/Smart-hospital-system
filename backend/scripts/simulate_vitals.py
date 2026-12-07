import requests
import time
import random
import json
import threading

API_URL = "http://localhost:5100/api/Iot/vitals"

# Simulate multiple rooms
rooms = ["101", "102", "103"]

def simulate_room(room_id):
    # Base baselines
    base_hr = random.randint(65, 85)
    base_o2 = random.randint(95, 99)
    
    while True:
        # Add random noise
        hr = base_hr + random.randint(-5, 5)
        o2 = min(100, max(85, base_o2 + random.randint(-2, 1)))
        
        # Simple string to represent ECG state
        # In a real app this might be a complex array of voltages, 
        # but for MVP a string state is sent and the frontend animates based on state.
        ecg = "Normal"
        if hr > 110:
            ecg = "Tachycardia"
        elif hr < 50:
            ecg = "Bradycardia"
            
        payload = {
            "roomId": room_id,
            "heartRate": hr,
            "oxygenLevel": o2,
            "ecgPattern": ecg
        }
        
        try:
            requests.post(API_URL, json=payload)
            print(f"[{room_id}] Sent HR:{hr} O2:{o2}% ECG:{ecg}")
        except Exception as e:
            print(f"[{room_id}] Failed to send data: {e}")
            
        # Send data every 1 second
        time.sleep(1)

threads = []
for r in rooms:
    t = threading.Thread(target=simulate_room, args=(r,))
    t.daemon = True
    t.start()
    threads.append(t)

print(f"Started IoT Simulator for rooms: {', '.join(rooms)}")
try:
    while True:
        time.sleep(1)
except KeyboardInterrupt:
    print("Stopping simulator.")
