/*
 ==============================================================================
  🏥 SMART HOSPITAL - SMART ICU ROOM NODE (NodeMCU v3 / ESP8266)
 ==============================================================================
  Board Target in Arduino IDE : NodeMCU 1.0 (ESP-12E Module)
  Baud Rate                   : 115200
  Protocol                    : Wi-Fi + MQTT (Eclipse Mosquitto)

  Zero-Conflict Hardware Pinout (Safe Boot — Avoids Strapping Pins D3/D4/D8):
  ----------------------------------------------------------------------------
  1. IR Receiver (VS1838B)    : OUT -> D5 (GPIO14) | VCC -> 3V3 | GND -> GND
  2. IR Transmitter (BC547)   : Base via 220Ω -> D2 (GPIO4) | IR LED+ -> VU(5V) | Emitter -> GND
  3. 5V Relay (3-Mode Lamp)   : IN  -> D1 (GPIO5)  | VCC -> VU(5V) | GND -> GND
  4. Room Temp/Hum (DHT11)    : DATA-> D6 (GPIO12) | VCC -> 3V3 | GND -> GND
  5. Active Alarm Buzzer      : (+) -> D7 (GPIO13) | (-) -> GND
  6. Smoke/Gas Sensor (MQ)    : A0  -> A0 (ADC0)   | VCC -> VU(5V) | GND -> GND

  MQTT Topics:
  ----------------------------------------------------------------------------
  - Publish Telemetry (2s)    : hospital/room/101/telemetry
  - Publish Captured IR       : hospital/room/101/ir/captured
  - Subscribe Commands        : hospital/room/101/command
                                (also supports icu/room1/ir/command)
 ==============================================================================
*/

#include <Arduino.h>
#include <ESP8266WiFi.h>
#include <PubSubClient.h>
#include <ArduinoJson.h>
#include <IRremoteESP8266.h>
#include <IRrecv.h>
#include <IRsend.h>
#include <IRutils.h>
#include <SimpleDHT.h>

// ============================================================================
// 0. Network, Room & Smoke Threshold Configuration
// ============================================================================
const char* ROOM_ID          = "101";
const char* DEVICE_ID        = "ESP8266_SMART_ROOM_101";
const char* WIFI_SSID        = "Ashraf";
const char* WIFI_PASS        = "24713521EaFc@#";
const char* MQTT_BROKER_IP   = "192.168.1.2"; // Mac local IP running Mosquitto
const int   MQTT_PORT        = 1883;

// Most 5V Optocoupler Relay Modules are Active-LOW (LOW = ON, HIGH = OFF).
const bool  RELAY_ACTIVE_LOW = true;

// Smoke alarm triggers ONLY when smoke concentration reaches 90% or above
// (90% of 1023 = ~921). Normal baseline air (~40-45%) will never trigger alarm.
int SMOKE_THRESHOLD_PERCENT  = 90;
const unsigned long MQ_WARMUP_MS = 30000; // 30s startup heater warm-up protection

// ============================================================================
// 1. Safe Pin Definitions (NodeMCU v3 / ESP8266)
// ============================================================================
const uint16_t PIN_RELAY     = 5;   // D1 (GPIO5)  - 5V Relay for 3-Mode Lamp
const uint16_t PIN_IR_SEND   = 4;   // D2 (GPIO4)  - IR Transmitter (BC547 Base)
const uint16_t PIN_IR_RECV   = 14;  // D5 (GPIO14) - IR Receiver (VS1838B OUT)
const uint16_t PIN_DHT11     = 12;  // D6 (GPIO12) - DHT11 Temp & Humidity
const uint16_t PIN_BUZZER    = 13;  // D7 (GPIO13) - Smoke Alarm Active Buzzer
const uint8_t  PIN_MQ_ANALOG = A0;  // A0 (ADC0)   - MQ Smoke Sensor Analog

// ============================================================================
// 2. Verified TV IR Codes (NEC, 32-bit)
// ============================================================================
const uint64_t TV_POWER    = 0xFE50AF;
const uint64_t TV_VOL_UP   = 0xFE9F60;
const uint64_t TV_VOL_DOWN = 0xFE1FE0;
const uint64_t TV_CH_UP    = 0xFEDF20;
const uint64_t TV_CH_DOWN  = 0xFE5FA0;
const uint64_t TV_MUTE     = 0xFED02F;

// ============================================================================
// 3. Hardware Instances & State Variables
// ============================================================================
WiFiClient espClient;
PubSubClient mqttClient(espClient);

IRrecv irrecv(PIN_IR_RECV);
IRsend irsend(PIN_IR_SEND);
decode_results irResults;

SimpleDHT11 dht11(PIN_DHT11);

char topicTelemetry[64];
char topicIrCaptured[64];
char topicCommand[64];
const char* topicLegacyIrCmd = "icu/room1/ir/command";

// Room Telemetry State
float roomTempC        = 24.0;
float roomHumidity     = 45.0;
bool  dhtValid         = false;
int   smokeRaw         = 0;
int   smokePercent     = 0;
bool  smokeAlert       = false;
bool  mqWarmupDone     = false;
int   highSmokeCount   = 0; // Consecutive high readings counter to prevent false spikes
bool  buzzerMuted      = false;
bool  buzzerState      = false;
unsigned long bootTime = 0;
unsigned long buzzerTestUntil = 0;

// Lamp Relay State & Non-Blocking Brightness Toggle Pulse (OFF -> ON)
bool  lightOn          = false;
bool  pulseActive      = false;
unsigned long pulseStartTime = 0;
const unsigned long RELAY_TOGGLE_GAP_MS = 350; // Clean OFF->ON toggle gap to step bulb brightness

// Last IR Activity (clean human-readable label)
String lastIrAction = "Ready";

// Non-blocking Timers
unsigned long lastDhtReadTime      = 0;
unsigned long lastSmokeReadTime    = 0;
unsigned long lastBuzzerToggleTime = 0;
unsigned long lastTelemetryTime    = 0;
unsigned long lastMqttRetryTime    = 0;
unsigned long lastWifiRetryTime    = 0;

void publishTelemetry();

// ============================================================================
// 4. Relay & 3-Mode Toggle Lamp Control
// ============================================================================
void writeRelayHardware(bool turnOn) {
  if (RELAY_ACTIVE_LOW) {
    digitalWrite(PIN_RELAY, turnOn ? LOW : HIGH);
  } else {
    digitalWrite(PIN_RELAY, turnOn ? HIGH : LOW);
  }
}

void turnLampOff() {
  pulseActive = false;
  lightOn = false;
  writeRelayHardware(false);
  Serial.println("💡 [LIGHT] Lamp OFF");
}

void turnLampOn() {
  pulseActive = false;
  lightOn = true;
  writeRelayHardware(true);
  Serial.println("💡 [LIGHT] Lamp ON");
}

// Performs ONE clean OFF -> ON switch cycle to step the bulb to its next brightness
void cycleLampBrightness() {
  if (!lightOn) {
    turnLampOn();
    return;
  }
  // Cut power briefly; loop() turns it back ON after RELAY_TOGGLE_GAP_MS
  writeRelayHardware(false);
  pulseActive = true;
  pulseStartTime = millis();
  Serial.println("💡 [LIGHT] Toggling OFF -> ON to switch bulb brightness...");
}

void processRelayPulse(unsigned long now) {
  if (!pulseActive) return;
  if (now - pulseStartTime >= RELAY_TOGGLE_GAP_MS) {
    writeRelayHardware(true);
    pulseActive = false;
    lightOn = true;
    Serial.println("💡 [LIGHT] Brightness switched!");
  }
}

// ============================================================================
// 5. Single-Shot IR Transmit & Receive Helpers
// ============================================================================
uint64_t parseHexString(const char* hexStr) {
  if (!hexStr) return 0;
  if (hexStr[0] == '0' && (hexStr[1] == 'x' || hexStr[1] == 'X')) {
    hexStr += 2;
  }
  return strtoull(hexStr, nullptr, 16);
}

void sendIrSignalOnce(decode_type_t protocol, uint64_t code, uint16_t bits) {
  if (protocol == UNKNOWN || protocol == UNUSED) {
    protocol = NEC;
  }
  if (bits == 0) {
    bits = 32;
  }

  // Send ONCE only (prevents double volume jump or mute-then-unmute)
  irsend.send(protocol, code, bits);
  delay(45);
  irrecv.enableIRIn(); // Re-enable IR receiver after transmission
}

void handlePresetTvCommand(const char* cmd) {
  uint64_t code = 0;
  const char* friendlyLabel = "TV Command";

  if (strcmp(cmd, "power") == 0)         { code = TV_POWER;    friendlyLabel = "TV Power"; }
  else if (strcmp(cmd, "vol_up") == 0)   { code = TV_VOL_UP;   friendlyLabel = "TV Volume +"; }
  else if (strcmp(cmd, "vol_down") == 0) { code = TV_VOL_DOWN; friendlyLabel = "TV Volume -"; }
  else if (strcmp(cmd, "ch_up") == 0)    { code = TV_CH_UP;    friendlyLabel = "TV Channel +"; }
  else if (strcmp(cmd, "ch_down") == 0)  { code = TV_CH_DOWN;  friendlyLabel = "TV Channel -"; }
  else if (strcmp(cmd, "mute") == 0)     { code = TV_MUTE;     friendlyLabel = "TV Mute"; }

  if (code != 0) {
    sendIrSignalOnce(NEC, code, 32);
    lastIrAction = String(friendlyLabel);
    Serial.printf("📺 [IR TX] Sent Once: %s\n", friendlyLabel);
  }
}

// ============================================================================
// 6. MQTT Command Callback
// ============================================================================
void onMqttMessage(char* topic, byte* payload, unsigned int length) {
#if ARDUINOJSON_VERSION_MAJOR >= 7
  JsonDocument doc;
#else
  StaticJsonDocument<512> doc;
#endif

  DeserializationError err = deserializeJson(doc, payload, length);
  if (err) {
    Serial.printf("⚠️ [MQTT] JSON Parse Error: %s\n", err.c_str());
    return;
  }

  const char* action  = doc["action"] | "";
  const char* device  = doc["device"] | "";
  const char* command = doc["command"] | "";

  // A. Preset TV command
  if (strcmp(action, "ir_tv") == 0 || strcmp(device, "tv") == 0) {
    handlePresetTvCommand(command);
    publishTelemetry();
    return;
  }

  // B. Universal IR Command (any saved Fan, TV, AC, or other remote button)
  if (strcmp(action, "ir_hex") == 0 || strcmp(action, "ir_send") == 0) {
    const char* protoStr = doc["protocol"] | "NEC";
    const char* hexStr   = doc["hexCode"]  | (const char*)(doc["hex"] | "");
    uint16_t bits        = doc["bits"]     | 32;
    const char* label    = doc["label"]    | "Remote Action";

    uint64_t code = parseHexString(hexStr);
    decode_type_t proto = strToDecodeType(protoStr);
    if (proto == UNKNOWN) proto = NEC;

    if (code != 0) {
      sendIrSignalOnce(proto, code, bits);
      lastIrAction = String(label);
      Serial.printf("📡 [IR TX] Sent Once '%s' [%s, %u bits]\n", label, protoStr, bits);
    }
    publishTelemetry();
    return;
  }

  // C. Smart Lamp Relay Commands (ON / OFF / Switch Brightness Toggle)
  if (strcmp(action, "light_on") == 0) {
    turnLampOn();
    publishTelemetry();
  } else if (strcmp(action, "light_off") == 0) {
    turnLampOff();
    publishTelemetry();
  } else if (strcmp(action, "light_toggle") == 0) {
    if (lightOn) turnLampOff();
    else turnLampOn();
    publishTelemetry();
  } else if (strcmp(action, "light_next") == 0 || strcmp(action, "light_level") == 0) {
    cycleLampBrightness();
    publishTelemetry();
  }
  // D. Smoke Alarm & Buzzer Commands
  else if (strcmp(action, "buzzer_mute") == 0) {
    buzzerMuted = doc["muted"] | true;
    if (buzzerMuted) {
      digitalWrite(PIN_BUZZER, LOW);
      buzzerState = false;
    }
    publishTelemetry();
  } else if (strcmp(action, "buzzer_test") == 0) {
    buzzerMuted = false;
    buzzerTestUntil = millis() + 800;
    publishTelemetry();
  }
}

// ============================================================================
// 7. MQTT Publish Functions
// ============================================================================
void publishTelemetry() {
  if (!mqttClient.connected()) return;

#if ARDUINOJSON_VERSION_MAJOR >= 7
  JsonDocument doc;
#else
  StaticJsonDocument<384> doc;
#endif

  int rawThreshold = (SMOKE_THRESHOLD_PERCENT * 1023) / 100;

  doc["roomId"]         = ROOM_ID;
  doc["temperature"]    = serialized(String(roomTempC, 1));
  doc["humidity"]       = serialized(String(roomHumidity, 1));
  doc["dhtValid"]       = dhtValid;
  doc["smokeRaw"]       = smokeRaw;
  doc["smokePercent"]   = smokePercent;
  doc["smokeThreshold"] = rawThreshold;
  doc["smokeAlert"]     = smokeAlert;
  doc["buzzerMuted"]    = buzzerMuted;
  doc["lightOn"]        = lightOn;
  doc["lightLevel"]     = lightOn ? 1 : 0;
  doc["lastIrCommand"]  = lastIrAction;

  char buffer[384];
  size_t len = serializeJson(doc, buffer, sizeof(buffer));
  mqttClient.publish(topicTelemetry, (const uint8_t*)buffer, len, true);
}

void publishCapturedIr(decode_type_t proto, uint64_t code, uint16_t bits) {
  char hexStr[24];
  snprintf(hexStr, sizeof(hexStr), "0x%llX", (unsigned long long)code);
  String protoName = typeToString(proto);

  Serial.println("\n🎯 [IR RX] Remote Signal Captured!");
  Serial.printf("   Protocol : %s | Hex : %s | Bits : %u\n", protoName.c_str(), hexStr, bits);

  if (!mqttClient.connected()) return;

#if ARDUINOJSON_VERSION_MAJOR >= 7
  JsonDocument doc;
#else
  StaticJsonDocument<256> doc;
#endif

  doc["roomId"]   = ROOM_ID;
  doc["protocol"] = protoName;
  doc["hexCode"]  = hexStr;
  doc["bits"]     = bits;

  char buffer[256];
  size_t len = serializeJson(doc, buffer, sizeof(buffer));
  mqttClient.publish(topicIrCaptured, (const uint8_t*)buffer, len, false);
}

// ============================================================================
// 8. Wi-Fi & MQTT Connection Management
// ============================================================================
void initWiFi() {
  Serial.printf("\n🌐 Connecting to WiFi: %s ", WIFI_SSID);
  WiFi.mode(WIFI_STA);
  WiFi.begin(WIFI_SSID, WIFI_PASS);

  int attempts = 0;
  while (WiFi.status() != WL_CONNECTED && attempts < 25) {
    delay(400);
    Serial.print(".");
    attempts++;
  }

  if (WiFi.status() == WL_CONNECTED) {
    Serial.println("\n✅ WiFi Connected!");
    Serial.printf("📌 NodeMCU IP: %s\n", WiFi.localIP().toString().c_str());
  } else {
    Serial.println("\n⚠️ WiFi still connecting... will retry in loop.");
  }
}

void checkMqttConnection(unsigned long now) {
  if (mqttClient.connected() || WiFi.status() != WL_CONNECTED) return;

  if (now - lastMqttRetryTime >= 5000) {
    lastMqttRetryTime = now;
    Serial.printf("🔌 Connecting to MQTT (%s:%d)... ", MQTT_BROKER_IP, MQTT_PORT);
    String clientId = String(DEVICE_ID) + "_" + String(random(0xffff), HEX);

    if (mqttClient.connect(clientId.c_str())) {
      Serial.println("CONNECTED ✅");
      mqttClient.subscribe(topicCommand);
      mqttClient.subscribe(topicLegacyIrCmd);
      publishTelemetry();
    } else {
      Serial.printf("FAILED (rc=%d). Retry in 5s.\n", mqttClient.state());
    }
  }
}

// ============================================================================
// 9. Setup & Main Loop
// ============================================================================
void setup() {
  Serial.begin(115200);
  delay(200);

  bootTime = millis();

  // Initialize Relay safely in OFF state
  pinMode(PIN_RELAY, OUTPUT);
  writeRelayHardware(false);

  // Initialize Buzzer safely in OFF state
  pinMode(PIN_BUZZER, OUTPUT);
  digitalWrite(PIN_BUZZER, LOW);

  snprintf(topicTelemetry, sizeof(topicTelemetry), "hospital/room/%s/telemetry", ROOM_ID);
  snprintf(topicIrCaptured, sizeof(topicIrCaptured), "hospital/room/%s/ir/captured", ROOM_ID);
  snprintf(topicCommand, sizeof(topicCommand), "hospital/room/%s/command", ROOM_ID);

  irrecv.enableIRIn();
  irsend.begin();

  Serial.println("\n====================================================");
  Serial.printf("  🏥 SMART ICU ROOM NODE READY — ROOM %s\n", ROOM_ID);
  Serial.println("  ⏳ MQ Smoke Sensor 30s Heater Warm-up Active...");
  Serial.println("====================================================");

  initWiFi();
  mqttClient.setServer(MQTT_BROKER_IP, MQTT_PORT);
  mqttClient.setBufferSize(512);
  mqttClient.setCallback(onMqttMessage);
}

void loop() {
  unsigned long now = millis();

  // 1. Keep Wi-Fi & MQTT Alive
  if (WiFi.status() != WL_CONNECTED) {
    if (now - lastWifiRetryTime >= 10000) {
      lastWifiRetryTime = now;
      WiFi.reconnect();
    }
  } else {
    checkMqttConnection(now);
    mqttClient.loop();
  }

  // 2. Non-blocking Lamp Brightness Toggle Pulse (OFF -> ON)
  processRelayPulse(now);

  // 3. Capture Incoming IR Signals (Ignore repeat codes)
  if (irrecv.decode(&irResults)) {
    if (irResults.value != 0xFFFFFFFFFFFFFFFFULL && irResults.value != 0) {
      publishCapturedIr(irResults.decode_type, irResults.value, irResults.bits);
    }
    irrecv.resume();
  }

  // 4. Read DHT11 Room Temperature & Humidity every 3 seconds
  if (now - lastDhtReadTime >= 3000) {
    lastDhtReadTime = now;
    byte temperature = 0;
    byte humidity = 0;
    int err = dht11.read(&temperature, &humidity, nullptr);
    if (err == SimpleDHTErrSuccess) {
      roomTempC = (float)temperature;
      roomHumidity = (float)humidity;
      dhtValid = true;
    }
  }

  // 5. Read MQ Smoke Sensor every 500ms (with 4x averaging, startup warm-up, & 90% threshold)
  if (now - lastSmokeReadTime >= 500) {
    lastSmokeReadTime = now;

    // Average 4 samples to filter out Wi-Fi ADC spikes
    long sum = 0;
    for (int i = 0; i < 4; i++) {
      sum += analogRead(PIN_MQ_ANALOG);
    }
    smokeRaw = (int)(sum / 4);
    smokePercent = constrain(map(smokeRaw, 0, 1023, 0, 100), 0, 100);

    // Complete startup warm-up once sensor settles below 65% OR 30 seconds elapse
    if (!mqWarmupDone) {
      if (smokePercent < 65 || (now - bootTime >= MQ_WARMUP_MS)) {
        mqWarmupDone = true;
        Serial.printf("✅ [MQ READY] Smoke sensor stabilized at %d%%. Alarm armed at >= %d%%.\n",
                      smokePercent, SMOKE_THRESHOLD_PERCENT);
      }
    }

    bool wasAlert = smokeAlert;

    if (mqWarmupDone) {
      if (smokePercent >= SMOKE_THRESHOLD_PERCENT) {
        if (highSmokeCount < 3) highSmokeCount++;
        // Require 3 consecutive readings (1.5s) >= 90% to confirm real smoke
        if (highSmokeCount >= 3) {
          smokeAlert = true;
        }
      } else if (smokePercent < (SMOKE_THRESHOLD_PERCENT - 8)) {
        // Hysteresis: clear alert cleanly once smoke drops below 82%
        highSmokeCount = 0;
        smokeAlert = false;
      }
    } else {
      // Suppress false alarm during initial cold-heater power-on spike
      smokeAlert = false;
      highSmokeCount = 0;
    }

    if (!smokeAlert && wasAlert) {
      buzzerMuted = false;
      digitalWrite(PIN_BUZZER, LOW);
      buzzerState = false;
      publishTelemetry();
    } else if (smokeAlert && !wasAlert) {
      Serial.printf("🚨 [SMOKE ALERT] Smoke reached %d%% (Threshold %d%%)\n",
                    smokePercent, SMOKE_THRESHOLD_PERCENT);
      publishTelemetry();
    }
  }

  // 6. Non-blocking Smoke Alarm Buzzer Pattern (250ms ON / 250ms OFF)
  bool shouldBeep = (smokeAlert && !buzzerMuted) || (now < buzzerTestUntil);
  if (shouldBeep) {
    if (now - lastBuzzerToggleTime >= 250) {
      lastBuzzerToggleTime = now;
      buzzerState = !buzzerState;
      digitalWrite(PIN_BUZZER, buzzerState ? HIGH : LOW);
    }
  } else if (buzzerState) {
    buzzerState = false;
    digitalWrite(PIN_BUZZER, LOW);
  }

  // 7. Periodic Telemetry Broadcast every 2 seconds
  if (now - lastTelemetryTime >= 2000) {
    lastTelemetryTime = now;
    publishTelemetry();
  }
}
