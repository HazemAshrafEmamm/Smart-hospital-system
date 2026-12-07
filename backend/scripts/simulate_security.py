import requests
import time
import random
import threading

API_BASE = "http://localhost:5100/api/Security"

# --- MOCK DATA ---
# Assume User IDs 2 (Doctor), 3 (Nurse), 4 (Pharmacist) exist in DB
staff_users = [2, 3, 4] 
parking_slots = ["P1", "P2", "P3", "P4", "P5"]
cameras = ["Main Entrance", "ER Door", "ICU Hallway"]

def simulate_parking():
    while True:
        slot = random.choice(parking_slots)
        is_occupied = random.choice([True, False])
        try:
            requests.post(f"{API_BASE}/parking", json={
                "slotNumber": slot,
                "isOccupied": is_occupied
            })
            print(f"[PARKING] Slot {slot} is now {'Occupied' if is_occupied else 'Vacant'}")
        except:
            pass
        time.sleep(random.randint(5, 15))

def simulate_attendance():
    while True:
        user_id = random.choice(staff_users)
        method = random.choice(["Face Recognition", "Fingerprint", "RFID Card"])
        try:
            requests.post(f"{API_BASE}/attendance", json={
                "userId": user_id,
                "method": method
            })
            print(f"[ATTENDANCE] User {user_id} checked in via {method}")
        except:
            pass
        time.sleep(random.randint(15, 30))

def simulate_ppe():
    while True:
        has_mask = random.random() > 0.3 # 70% chance they have a mask
        camera = random.choice(cameras)
        try:
            requests.post(f"{API_BASE}/ppe", json={
                "maskDetected": has_mask,
                "cameraLocation": camera
            })
            print(f"[PPE] {camera}: Mask={has_mask}")
        except:
            pass
        time.sleep(random.randint(8, 20))

if __name__ == "__main__":
    print("Starting Security & Facility Simulator...")
    threading.Thread(target=simulate_parking, daemon=True).start()
    threading.Thread(target=simulate_attendance, daemon=True).start()
    threading.Thread(target=simulate_ppe, daemon=True).start()
    
    try:
        while True:
            time.sleep(1)
    except KeyboardInterrupt:
        print("Simulator stopped.")
