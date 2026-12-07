import cv2
from ultralytics import YOLO
import requests
import numpy as np
import time

model = YOLO('best.pt')

url = 'http://192.168.1.45/capture'

parking_slots = {
    "Slot 1": [490, 100, 590, 400],
    "Slot 2": [380, 100, 480, 400],
    "Slot 3": [270, 100, 370, 400],
    "Slot 4": [160, 100, 260, 400],
    "Slot 5": [50, 100, 150, 400]
}

def get_esp_image(url):
    try:
        img_resp = requests.get(url, timeout=10)
        img_arr = np.array(bytearray(img_resp.content), dtype=np.uint8)
        img = cv2.imdecode(img_arr, -1)
        return img
    except Exception as e:
        print(f"Error connecting to ESP: {e}")
        return None

def update_parking_slot_in_database(slot_name, is_occupied):
    # Map 'Slot 1' to 'P1', 'Slot 2' to 'P2', etc.
    db_slot = slot_name.replace("Slot ", "P")
    
    url = 'http://localhost:5100/api/Security/parking'
    payload = {
        "SlotNumber": db_slot,
        "IsOccupied": is_occupied
    }
    try:
        response = requests.post(url, json=payload, timeout=5)
        if response.status_code != 200:
            print(f"Failed to update {db_slot}: HTTP {response.status_code}")
    except Exception as e:
        print(f"API Error updating {db_slot}: {e}")

print("System Started... Press Ctrl+C to stop.")

while True:
    print("\n--- New Check Cycle Started ---")
    img = get_esp_image(url)
    
    if img is not None:
        
        results = model(img, conf=0.5, verbose=False)
        
        detected_cars = []
        for r in results:
            for box in r.boxes.xyxy:
                detected_cars.append(box.tolist())

        status = {}
        for slot_name, coords in parking_slots.items():
            is_full = False
            sx1, sy1, sx2, sy2 = coords
            
            for car_box in detected_cars:
                cx1, cy1, cx2, cy2 = car_box
                center_x = (cx1 + cx2) / 2
                center_y = (cy1 + cy2) / 2
                
                if sx1 < center_x < sx2 and sy1 < center_y < sy2:
                    is_full = True
                    break
            
            status[slot_name] = "Full 🔴" if is_full else "Empty 🟢"
            
            # Send update to backend
            update_parking_slot_in_database(slot_name, is_full)
            
        print(f"Time: {time.strftime('%H:%M:%S')}")
        for slot, state in status.items():
            print(f"{slot}: {state}")

        cv2.imshow('Smart Parking Status', img)
        cv2.waitKey(5000)
        cv2.destroyAllWindows() 
        
    else:
        print("Failed to get image. Retrying in next cycle...")

    print("Sleeping for 60 seconds...")
    time.sleep(60)