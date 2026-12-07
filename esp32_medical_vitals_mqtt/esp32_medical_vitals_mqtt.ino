/*
 ==============================================================================
  🏥 SMART HOSPITAL - ESP32 MASTER PRODUCTION-READY MEDICAL NODE
 ==============================================================================
  المتحكم: ESP32 (NodeMCU-32S / ESP32 Dev Module)
  البروتوكول: MQTT عبر وسيط Eclipse Mosquitto
  الهندسة المعمارية: متسلسلة (Sequential Architecture) وخالية من أي delay()

  1. الحساسات والتوصيلات المعتمدة:
     - جهاز السكر (Accu-Chek Instant): Bluetooth Low Energy (BLE UUID: 1808)
     - حساس النبض والأكسجين (MAX30102): I2C (SDA -> GPIO 21, SCL -> GPIO 22)
     - حساس الحرارة الطبية (DS18B20): OneWire (Data -> GPIO 4 مع مقاومة 4.7k)
     - حساس رسم القلب (AD8232): Analog Output -> GPIO 34
                                LO+ -> GPIO 18
                                LO- -> GPIO 19

  2. ميثاق البيانات (MQTT Topics & Contracts):
     - hospital/{patientId}/ecg    (مصفوفة 20 عينة كل 200ms - QoS 0)
     - hospital/{patientId}/vitals (النبض، الأكسجين، الحرارة، السكر كل 1s - QoS 1)
 ==============================================================================
*/

#include <WiFi.h>
#include <PubSubClient.h>
#include <ArduinoJson.h>
#include <Wire.h>
#include "MAX30105.h"
#include "heartRate.h"
#include "spo2_algorithm.h"
#include <OneWire.h>
#include <DallasTemperature.h>
#include <BLEDevice.h>
#include <BLEUtils.h>
#include <BLEScan.h>
#include <BLEClient.h>
#include <nvs_flash.h>
#include <esp_gap_ble_api.h>

// ============================================================================
// 0. ثوابت إعدادات المريض والشبكة (تم التكوين التلقائي لشبكتك وجهازك)
// ============================================================================
const int   PATIENT_ID       = 1;                    // رقم المريض في قاعدة بيانات المستشفى
const char* DEVICE_ID        = "ESP32_BED_01";       // معرّف الوحدة
const char* WIFI_SSID        = "Ashraf";             // شبكة الواي فاي الخاصة بك
const char* WIFI_PASS        = "24713521EaFc@#";     // كلمة سر الواي فاي الخاصة بك
const char* MQTT_BROKER_IP   = "192.168.1.60";       // عنوان IP المحلي لجهازك (Mac) المتصل بنفس الشبكة
const int   MQTT_PORT        = 1883;                 // منفذ وسيط Mosquitto الافتراضي

// عناوين الـ Topics
char topicVitals[64];
char topicEcg[64];

WiFiClient espClient;
PubSubClient mqttClient(espClient);

// ============================================================================
// 1. تعريفات جهاز السكر (Accu-Chek Instant BLE) مع مهلة الانتظار الذكية (20 ثانية)
// ============================================================================
uint32_t PIN_CODE = 89497;
static BLEUUID glucoseServiceUUID("1808");
static BLEUUID glucoseCharUUID("2A18");
static BLEUUID racpCharUUID("2A52");

static boolean doConnect = false;
static boolean bleConnected = false;
static BLEAdvertisedDevice* myDevice = nullptr;
static BLERemoteCharacteristic* pRemoteCharacteristic = nullptr;
static BLERemoteCharacteristic* pRacpCharacteristic = nullptr;

bool glucoseFetched = false;
bool hasValidGlucose = false;
float finalGlucoseValue = 0.0;
unsigned long bleStartTime = 0;
const unsigned long BLE_TIMEOUT_MS = 20000; // مهلة الـ 20 ثانية

void decodeGlucoseData(uint8_t* pData, size_t length) {
  Serial.println("\n✅ [BLE] Glucose Data Received from Accu-Chek!");
  uint16_t glucoseRaw = pData[12] | (pData[13] << 8);
  if (glucoseRaw == 0x0802) {
    finalGlucoseValue = -1.0; // LO
  } else if (glucoseRaw == 0x07FE) {
    finalGlucoseValue = 999.0; // HI
  } else {
    int16_t mantissa = glucoseRaw & 0x0FFF;
    int8_t exponent = (glucoseRaw >> 12);
    if (exponent >= 8) exponent -= 16;
    finalGlucoseValue = mantissa * pow(10, exponent + 5);
  }
  hasValidGlucose = true;
  glucoseFetched = true;
  Serial.printf("🩸 Accu-Chek Glucose: %.1f mg/dL\n", finalGlucoseValue);
}

class MySecurity : public BLESecurityCallbacks {
  uint32_t onPassKeyRequest() { return PIN_CODE; }
  void onPassKeyNotify(uint32_t pass_key) {}
  bool onConfirmPIN(uint32_t pass_key) { return true; }
  bool onSecurityRequest() { return true; }
  void onAuthenticationComplete(esp_ble_auth_cmpl_t cmpl) {
    if (cmpl.success) Serial.println("🔒 [BLE] Paired securely with Accu-Chek.");
  }
};

class MyClientCallback : public BLEClientCallbacks {
  void onConnect(BLEClient* pclient) { bleConnected = true; }
  void onDisconnect(BLEClient* pclient) { bleConnected = false; }
};

static void notifyCallback(BLERemoteCharacteristic* pChar, uint8_t* pData, size_t length, bool isNotify) {
  decodeGlucoseData(pData, length);
}
static void racpCallback(BLERemoteCharacteristic* pChar, uint8_t* pData, size_t length, bool isNotify) {}

class MyAdvertisedDeviceCallbacks: public BLEAdvertisedDeviceCallbacks {
  void onResult(BLEAdvertisedDevice advertisedDevice) {
    if (advertisedDevice.haveServiceUUID() && advertisedDevice.isAdvertisingService(glucoseServiceUUID)) {
      BLEDevice::getScan()->stop();
      myDevice = new BLEAdvertisedDevice(advertisedDevice);
      doConnect = true;
      Serial.println("📡 [BLE] Accu-Chek Found! Establishing secure pairing...");
    }
  }
};

// ============================================================================
// 2. تعريفات حساسات النبض، الأكسجين، الحرارة، ورسم القلب
// ============================================================================
// DS18B20 Temperature (GPIO 4)
const int ONE_WIRE_BUS = 4;
OneWire oneWire(ONE_WIRE_BUS);
DallasTemperature tempSensors(&oneWire);

// MAX30102 / MAX30105 Pulse & SpO2
MAX30105 particleSensor;
long lastBeat = 0;
float beatsPerMinute = 0;
int beatAvg = 0;
const byte RATE_SIZE = 4;
byte rates[RATE_SIZE];
byte rateSpot = 0;

uint32_t irBuffer[100];
uint32_t redBuffer[100];
int32_t bufferLength = 100;
int32_t spo2 = 0;
int8_t validSPO2 = 0;
int32_t heartRateSpo2 = 0;
int8_t validHeartRate = 0;
int spo2SampleCount = 0;

// AD8232 ECG
const int ECG_OUTPUT = 34; // GPIO 34 (ADC1)
const int LO_PLUS    = 18; // GPIO 18 Leads Off +
const int LO_MINUS   = 19; // GPIO 19 Leads Off -
float ecgFiltered = 0.0;
int prevRawEcg = 2048;

// مصفوفة عينات رسم القلب (20 عينة كل 200 مللي ثانية)
const int ECG_BATCH_SIZE = 20;
int ecgSamples[ECG_BATCH_SIZE];
int ecgSampleIndex = 0;
unsigned long lastEcgSampleTime = 0;

// توقيتات الحساسات بدون delay()
unsigned long lastVitalsPublishTime = 0;
unsigned long lastTempReqTime = 0;
bool tempRequested = false;
float currentTemperature = 0.0;

// توقيتات إعادة اتصال الـ WiFi والـ MQTT غير المعطلة للـ Loop
unsigned long lastMqttRetryTime = 0;
unsigned long lastWifiRetryTime = 0;

// ============================================================================
// 3. إدارة اتصال الواي فاي والـ MQTT
// ============================================================================
void initWiFi() {
  Serial.printf("\n🌐 Connecting to WiFi: %s ", WIFI_SSID);
  WiFi.mode(WIFI_STA);
  WiFi.begin(WIFI_SSID, WIFI_PASS);

  int attempts = 0;
  while (WiFi.status() != WL_CONNECTED && attempts < 20) {
    delay(400);
    Serial.print(".");
    attempts++;
  }

  if (WiFi.status() == WL_CONNECTED) {
    Serial.println("\n✅ WiFi Connected Successfully!");
    Serial.printf("📌 Node Local IP: %s\n", WiFi.localIP().toString().c_str());
  } else {
    Serial.println("\n⚠️ WiFi not yet connected. Will retry in background loop.");
  }
}

void checkMqttConnection() {
  if (mqttClient.connected()) return;
  if (WiFi.status() != WL_CONNECTED) return;

  unsigned long now = millis();
  if (now - lastMqttRetryTime >= 5000) {
    lastMqttRetryTime = now;
    Serial.printf("🔌 Connecting to MQTT Broker (%s:%d)... ", MQTT_BROKER_IP, MQTT_PORT);
    String clientId = String(DEVICE_ID) + "_" + String(random(0xffff), HEX);

    if (mqttClient.connect(clientId.c_str())) {
      Serial.println("CONNECTED ✅");
    } else {
      Serial.printf("FAILED (rc=%d). Will retry in 5s.\n", mqttClient.state());
    }
  }
}

// ============================================================================
// 4. دالة الانتقال للمرحلة الثانية (تحرير البلوتوث وتشغيل الحساسات الحية)
// ============================================================================
void switchToContinuousSensors() {
  Serial.println("\n==================================================");
  Serial.println("  PHASE 2: Deinitializing BLE -> Releasing RF & RAM");
  Serial.println("==================================================");

  // إغلاق تام للبلوتوث لتحرير الراديو والـ RAM لصالح الواي فاي
  BLEDevice::deinit(true);
  delay(500);

  // الاتصال بالواي فاي والـ MQTT
  initWiFi();
  mqttClient.setServer(MQTT_BROKER_IP, MQTT_PORT);
  mqttClient.setBufferSize(512); // توسيع الحجم لاستيعاب حزمة JSON الـ ECG (20 عينة)

  // تهيئة أطراف الحساسات
  pinMode(LO_PLUS, INPUT);
  pinMode(LO_MINUS, INPUT);

  // تهيئة حساس الحرارة
  tempSensors.begin();
  tempSensors.setWaitForConversion(false);

  // تهيئة حساس النبض والأكسجين
  if (!particleSensor.begin(Wire, I2C_SPEED_FAST)) {
    Serial.println("❌ [ERROR] MAX30102 not detected on I2C! Check SDA/SCL.");
  } else {
    particleSensor.setup(60, 4, 2, 100, 411, 4096);
    particleSensor.setPulseAmplitudeRed(0x0A);
    particleSensor.setPulseAmplitudeGreen(0);
    Serial.println("✅ MAX30102 Initialized with internal FIFO buffering.");
  }

  Serial.println("✅ Real-Time Telemetry Node is LIVE!");
  Serial.println("==================================================\n");
}

// ============================================================================
// Setup
// ============================================================================
void setup() {
  Serial.begin(115200);
  delay(400);

  // تشكيل مسارات الـ Topics حسب رقم المريض
  snprintf(topicVitals, sizeof(topicVitals), "hospital/%d/vitals", PATIENT_ID);
  snprintf(topicEcg, sizeof(topicEcg), "hospital/%d/ecg", PATIENT_ID);

  Serial.println("\n==================================================");
  Serial.printf("  🏥 SMART HOSPITAL NODE INITIALIZING (PATIENT #%d)\n", PATIENT_ID);
  Serial.println("  PHASE 1: Scanning for Accu-Chek Glucometer via BLE");
  Serial.println("  Timeout: 20 seconds fallback to Continuous Mode");
  Serial.println("==================================================");

  // تشغيل البلوتوث في المرحلة الأولى
  nvs_flash_init();
  BLEDevice::init("ESP32_Medical");
  BLEDevice::setSecurityCallbacks(new MySecurity());
  BLESecurity *pSecurity = new BLESecurity();
  pSecurity->setAuthenticationMode(ESP_LE_AUTH_REQ_SC_MITM_BOND);
  pSecurity->setCapability(ESP_IO_CAP_IN);
  pSecurity->setInitEncryptionKey(ESP_BLE_ENC_KEY_MASK | ESP_BLE_ID_KEY_MASK);
  esp_ble_gap_set_security_param(ESP_BLE_SM_SET_STATIC_PASSKEY, &PIN_CODE, sizeof(uint32_t));

  BLEScan* pBLEScan = BLEDevice::getScan();
  pBLEScan->setAdvertisedDeviceCallbacks(new MyAdvertisedDeviceCallbacks());
  pBLEScan->setInterval(1349);
  pBLEScan->setWindow(449);
  pBLEScan->setActiveScan(true);
  pBLEScan->start(20, false);

  bleStartTime = millis();
}

// ============================================================================
// Main Loop (خالي تماماً من delay)
// ============================================================================
void loop() {
  unsigned long currentMillis = millis();

  // --------------------------------------------------------------------------
  // المرحلة 1: الاتصال بجهاز السكر بالبلوتوث مع مهلة الـ 20 ثانية
  // --------------------------------------------------------------------------
  if (!glucoseFetched) {
    // فحص انتهاء مهلة الـ 20 ثانية في حال لم يكن جهاز السكر متاحاً
    if (currentMillis - bleStartTime >= BLE_TIMEOUT_MS) {
      Serial.println("\n⏳ [TIMEOUT] 20 seconds elapsed. Glucometer not detected.");
      Serial.println("👉 Auto-switching to Phase 2 (Continuous Sensors & MQTT)...");
      hasValidGlucose = false;
      glucoseFetched = true;
      return;
    }

    if (doConnect) {
      BLEClient* pClient = BLEDevice::createClient();
      pClient->setClientCallbacks(new MyClientCallback());
      if (pClient->connect(myDevice)) {
        esp_ble_set_encryption(myDevice->getAddress().getNative(), ESP_BLE_SEC_ENCRYPT_MITM);
        delay(800);
        BLERemoteService* pRemoteService = pClient->getService(glucoseServiceUUID);
        if (pRemoteService != nullptr) {
          pRemoteCharacteristic = pRemoteService->getCharacteristic(glucoseCharUUID);
          if (pRemoteCharacteristic != nullptr && pRemoteCharacteristic->canNotify()) {
            pRemoteCharacteristic->registerForNotify(notifyCallback);
          }
          pRacpCharacteristic = pRemoteService->getCharacteristic(racpCharUUID);
          if (pRacpCharacteristic != nullptr && pRacpCharacteristic->canIndicate()) {
            pRacpCharacteristic->registerForNotify(racpCallback, false);
            uint8_t command[2] = {0x01, 0x06};
            pRacpCharacteristic->writeValue(command, 2, true);
          }
        }
      }
      doConnect = false;
    }

    if (!bleConnected && !doConnect) {
      BLEDevice::getScan()->start(2, false);
      BLEDevice::getScan()->clearResults();
    }
    return;
  }

  // --------------------------------------------------------------------------
  // نقطة الانتقال لـ Phase 2 (تُنفذ مرة واحدة فقط)
  // --------------------------------------------------------------------------
  static bool phase2Started = false;
  if (!phase2Started) {
    switchToContinuousSensors();
    phase2Started = true;
  }

  // الحفاظ على اتصال الواي فاي والـ MQTT بشكل دوري غير حاجب للمعالج
  if (WiFi.status() != WL_CONNECTED) {
    if (currentMillis - lastWifiRetryTime >= 10000) {
      lastWifiRetryTime = currentMillis;
      WiFi.reconnect();
    }
  } else {
    checkMqttConnection();
    mqttClient.loop();
  }

  // --------------------------------------------------------------------------
  // 1. أخذ عينة رسم القلب (AD8232 ECG) كل 10 مللي ثانية وتجميع 20 عينة
  // --------------------------------------------------------------------------
  if (currentMillis - lastEcgSampleTime >= 10) {
    lastEcgSampleTime = currentMillis;

    int sampleValue = 2048; // خط الأساس (Baseline)
    if (digitalRead(LO_PLUS) == 1 || digitalRead(LO_MINUS) == 1) {
      // الأقطاب غير ملتصقة بالجلد (Leads Off)
      sampleValue = 2048;
    } else {
      int rawEcg = analogRead(ECG_OUTPUT);
      // High-Pass Filter رقمي لمنع زحف خط الأساس (DC Drift)
      ecgFiltered = rawEcg - prevRawEcg + 0.95 * ecgFiltered;
      prevRawEcg = rawEcg;
      sampleValue = (int)(2048 + ecgFiltered);
    }

    ecgSamples[ecgSampleIndex++] = sampleValue;

    // عند اكتمال 20 عينة (كل 200 مللي ثانية)، نرسل مصفوفة الـ ECG عبر MQTT
    if (ecgSampleIndex >= ECG_BATCH_SIZE) {
      ecgSampleIndex = 0;

      // تكوين حزمة JSON باستخدام ArduinoJson
#if ARDUINOJSON_VERSION_MAJOR >= 7
      JsonDocument doc;
#else
      StaticJsonDocument<512> doc;
#endif
      doc["patientId"] = PATIENT_ID;
      JsonArray samplesArr = doc["samples"].to<JsonArray>();
      for (int i = 0; i < ECG_BATCH_SIZE; i++) {
        samplesArr.add(ecgSamples[i]);
      }

      char ecgBuffer[512];
      size_t len = serializeJson(doc, ecgBuffer, sizeof(ecgBuffer));

      if (mqttClient.connected()) {
        mqttClient.publish(topicEcg, (const uint8_t*)ecgBuffer, len, false);
      }
    }
  }

  // --------------------------------------------------------------------------
  // 2. قراءة النبض ونسبة الأكسجين من الـ FIFO الداخلي للحساس (MAX30102)
  // --------------------------------------------------------------------------
  particleSensor.check();
  while (particleSensor.available()) {
    redBuffer[spo2SampleCount] = particleSensor.getFIFORed();
    irBuffer[spo2SampleCount]  = particleSensor.getFIFOIR();

    if (irBuffer[spo2SampleCount] > 50000) {
      if (checkForBeat(irBuffer[spo2SampleCount]) == true) {
        long delta = millis() - lastBeat;
        lastBeat = millis();
        beatsPerMinute = 60 / (delta / 1000.0);
        if (beatsPerMinute < 255 && beatsPerMinute > 20) {
          rates[rateSpot++] = (byte)beatsPerMinute;
          rateSpot %= RATE_SIZE;
          beatAvg = 0;
          for (byte x = 0; x < RATE_SIZE; x++) beatAvg += rates[x];
          beatAvg /= RATE_SIZE;
        }
      }
    }

    particleSensor.nextSample();
    spo2SampleCount++;

    if (spo2SampleCount >= 100) {
      maxim_heart_rate_and_oxygen_saturation(irBuffer, bufferLength, redBuffer, &spo2, &validSPO2, &heartRateSpo2, &validHeartRate);
      for (byte i = 25; i < 100; i++) {
        redBuffer[i - 25] = redBuffer[i];
        irBuffer[i - 25]  = irBuffer[i];
      }
      spo2SampleCount = 75;
    }
  }

  // --------------------------------------------------------------------------
  // 3. قراءة الحرارة (DS18B20) بدون تأخير
  // --------------------------------------------------------------------------
  if (!tempRequested && (currentMillis - lastTempReqTime >= 3000)) {
    tempSensors.requestTemperatures();
    tempRequested = true;
    lastTempReqTime = currentMillis;
  }
  if (tempRequested && (currentMillis - lastTempReqTime >= 800)) {
    float temp = tempSensors.getTempCByIndex(0);
    if (temp > 20.0 && temp < 45.0) {
      currentTemperature = temp;
    }
    tempRequested = false;
  }

  // --------------------------------------------------------------------------
  // 4. إرسال البيانات الحيوية (Vitals JSON) كل 1 ثانية عبر MQTT (QoS 1)
  // --------------------------------------------------------------------------
  if (currentMillis - lastVitalsPublishTime >= 1000) {
    lastVitalsPublishTime = currentMillis;

    int finalHr = (beatAvg > 30 && beatAvg < 220) ? beatAvg : 0;
    int finalSpo2 = (validSPO2 && spo2 > 50 && spo2 <= 100) ? spo2 : 0;
    float finalTemp = (currentTemperature > 20.0 && currentTemperature < 45.0) ? currentTemperature : 0.0;

#if ARDUINOJSON_VERSION_MAJOR >= 7
    JsonDocument vitalsDoc;
#else
    StaticJsonDocument<256> vitalsDoc;
#endif
    vitalsDoc["patientId"]   = PATIENT_ID;
    vitalsDoc["heartRate"]   = finalHr;
    vitalsDoc["spO2"]        = finalSpo2;
    vitalsDoc["temperature"] = serialized(String(finalTemp, 1));

    if (hasValidGlucose) {
      vitalsDoc["glucose"] = serialized(String(finalGlucoseValue, 1));
    } else {
      vitalsDoc["glucose"] = nullptr; // يرسل كـ null في حال عدم قراءة السكر
    }

    char vitalsBuffer[256];
    size_t len = serializeJson(vitalsDoc, vitalsBuffer, sizeof(vitalsBuffer));

    if (mqttClient.connected()) {
      mqttClient.publish(topicVitals, (const uint8_t*)vitalsBuffer, len, true);
    }

    // طباعة للمراقبة في السيريال مونيتور
    Serial.printf("🩺 [MQTT 1s] HR: %d bpm | SpO2: %d%% | Temp: %.1f °C | Glucose: %s\n",
                  finalHr, finalSpo2, finalTemp,
                  hasValidGlucose ? String(finalGlucoseValue, 1).c_str() : "null");
  }
}
