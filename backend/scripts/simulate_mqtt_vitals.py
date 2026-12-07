#!/usr/bin/env python3
"""
Medical Vitals & ECG Waveform MQTT Simulator
Simulates a real hospital patient monitoring unit (ESP32) sending data to Mosquitto.
Topics:
  - hospital/{patientId}/vitals  (1 Hz)
  - hospital/{patientId}/ecg     (5 Hz, 20 samples per batch = 100 Hz signal)
"""

import sys
import time
import math
import random
import json
import threading
import paho.mqtt.client as mqtt

BROKER_HOST = "localhost"
BROKER_PORT = 1883
PATIENT_ID = 1

TOPIC_VITALS = f"hospital/{PATIENT_ID}/vitals"
TOPIC_ECG = f"hospital/{PATIENT_ID}/ecg"

# State
is_running = True
is_critical_mode = False

# ECG Signal Generator parameters
SAMPLE_RATE = 100  # 100 samples per second
BATCH_SIZE = 20    # 20 samples per batch
INTERVAL_S = BATCH_SIZE / SAMPLE_RATE  # 0.2s = 200ms

def generate_ecg_sample(t, hr_bpm):
    """
    Synthesize a realistic ECG waveform around a 2048 baseline (12-bit ADC).
    P-wave, PR-segment, Q-drop, R-peak, S-drop, ST-segment, T-wave.
    """
    heart_period = 60.0 / max(30, hr_bpm)
    phase = (t % heart_period) / heart_period  # 0.0 to 1.0

    baseline = 2048.0
    noise = random.uniform(-10, 10)
    voltage = 0.0

    if 0.10 <= phase < 0.20:
        # P wave
        voltage = 120.0 * math.sin((phase - 0.10) / 0.10 * math.pi)
    elif 0.26 <= phase < 0.28:
        # Q wave (negative deflection)
        voltage = -150.0 * math.sin((phase - 0.26) / 0.02 * math.pi)
    elif 0.28 <= phase < 0.32:
        # R wave (tall sharp spike)
        voltage = 950.0 * math.sin((phase - 0.28) / 0.04 * math.pi)
    elif 0.32 <= phase < 0.35:
        # S wave (sharp drop)
        voltage = -280.0 * math.sin((phase - 0.32) / 0.03 * math.pi)
    elif 0.45 <= phase < 0.65:
        # T wave (rounded repolarization)
        voltage = 220.0 * math.sin((phase - 0.45) / 0.20 * math.pi)

    return int(baseline + voltage + noise)

def ecg_publisher(client):
    """High-speed 5 Hz thread publishing batches of 20 ECG points (QoS 0)."""
    global is_running, is_critical_mode
    t = 0.0
    dt = 1.0 / SAMPLE_RATE

    while is_running:
        hr = 135 if is_critical_mode else 75
        samples = []
        for _ in range(BATCH_SIZE):
            samples.append(generate_ecg_sample(t, hr))
            t += dt

        payload = {
            "patientId": PATIENT_ID,
            "samples": samples
        }

        try:
            client.publish(TOPIC_ECG, json.dumps(payload), qos=0)
        except Exception as e:
            print(f"[ECG Error] {e}")

        time.sleep(INTERVAL_S)

def vitals_publisher(client):
    """1 Hz thread publishing vital signs JSON (QoS 1)."""
    global is_running, is_critical_mode
    glucose_baseline = 105.0

    while is_running:
        if is_critical_mode:
            hr = random.randint(130, 142)  # Tachycardia
            spo2 = random.randint(86, 89)  # Hypoxia
            temp = round(38.8 + random.uniform(0.1, 0.4), 1)  # Fever
            glucose = round(265.0 + random.uniform(-5, 10), 1) # High glucose
        else:
            hr = random.randint(72, 82)
            spo2 = random.randint(97, 99)
            temp = round(37.0 + random.uniform(-0.2, 0.2), 1)
            glucose = round(glucose_baseline + random.uniform(-3, 3), 1)

        payload = {
            "patientId": PATIENT_ID,
            "heartRate": hr,
            "spO2": spo2,
            "temperature": temp,
            "glucose": glucose
        }

        try:
            client.publish(TOPIC_VITALS, json.dumps(payload), qos=1)
            mode_badge = "\033[91m[CRITICAL]\033[0m" if is_critical_mode else "\033[92m[NORMAL]\033[0m"
            print(f"{mode_badge} Sent Vitals: HR={hr} bpm | SpO2={spo2}% | Temp={temp}°C | Glucose={glucose} mg/dL")
        except Exception as e:
            print(f"[Vitals Error] {e}")

        time.sleep(1.0)

def main():
    global is_running, is_critical_mode

    print("\n" + "=" * 60)
    print("  🩺 SMART HOSPITAL - MEDICAL IOT MQTT SIMULATOR")
    print(f"  Broker: {BROKER_HOST}:{BROKER_PORT} | Patient ID: {PATIENT_ID}")
    print("=" * 60)

    client = mqtt.Client(mqtt.CallbackAPIVersion.VERSION2, client_id=f"Simulator_Patient_{PATIENT_ID}")
    try:
        client.connect(BROKER_HOST, BROKER_PORT, keepalive=60)
        client.loop_start()
        print(" Connected to Eclipse Mosquitto successfully!\n")
    except Exception as e:
        print(f"❌ Failed to connect to MQTT broker at {BROKER_HOST}:{BROKER_PORT}: {e}")
        print("Make sure the Mosquitto container is running (docker ps).")
        sys.exit(1)

    t_ecg = threading.Thread(target=ecg_publisher, args=(client,), daemon=True)
    t_vitals = threading.Thread(target=vitals_publisher, args=(client,), daemon=True)

    t_ecg.start()
    t_vitals.start()

    print("🚀 Streaming live ECG waveforms and Vitals...")
    print("👉 Press 'c' + Enter to toggle CRITICAL ALARM mode (Tachycardia / Low SpO2)")
    print("👉 Press 'q' + Enter to quit\n")

    try:
        while is_running:
            cmd = input().strip().lower()
            if cmd == 'c':
                is_critical_mode = not is_critical_mode
                status = "ACTIVE 🚨" if is_critical_mode else "NORMAL ✅"
                print(f"\n>>> Critical Mode Toggled: {status}\n")
            elif cmd == 'q':
                break
    except KeyboardInterrupt:
        pass
    finally:
        is_running = False
        print("\nStopping simulator...")
        client.loop_stop()
        client.disconnect()
        print("Done.")

if __name__ == "__main__":
    main()
