#include <WiFi.h>
#include <HTTPClient.h>
#include <SPI.h>
#include <MFRC522.h>
#include <ArduinoJson.h> // Make sure to install ArduinoJson library in Arduino IDE

// ==========================================
// CONFIGURATION
// ==========================================
const char* ssid = "Ashraf";           // Replace with your WiFi SSID
const char* password = "24713521EaFc@#";   // Replace with your WiFi Password

// Backend API Endpoint 
const char* serverUrl = "http://192.168.1.34:5100/api/Security/attendance/rfid";

// RFID Pins for ESP32
#define RST_PIN         22
#define SS_PIN          5

MFRC522 mfrc522(SS_PIN, RST_PIN);

void setup() {
  Serial.begin(115200);
  while (!Serial);

  // Initialize SPI bus and MFRC522
  SPI.begin();
  mfrc522.PCD_Init();
  delay(4);
  mfrc522.PCD_DumpVersionToSerial();
  Serial.println("RFID Scanner Ready. Please scan a card...");

  // Connect to WiFi
  Serial.print("Connecting to WiFi");
  WiFi.begin(ssid, password);
  while (WiFi.status() != WL_CONNECTED) {
    delay(500);
    Serial.print(".");
  }
  Serial.println("\nConnected to WiFi!");
  Serial.print("ESP32 IP Address: ");
  Serial.println(WiFi.localIP());
}

void loop() {
  // Check if a new card is present
  if (!mfrc522.PICC_IsNewCardPresent()) {
    return;
  }

  // Read the card serial number
  if (!mfrc522.PICC_ReadCardSerial()) {
    return;
  }

  // Get UID as a string
  String uidString = "";
  for (byte i = 0; i < mfrc522.uid.size; i++) {
    uidString += (mfrc522.uid.uidByte[i] < 0x10 ? "0" : "");
    uidString += String(mfrc522.uid.uidByte[i], HEX);
    if (i < mfrc522.uid.size - 1) {
      uidString += " ";
    }
  }
  uidString.toUpperCase();

  Serial.println("===========================");
  Serial.print("Card Scanned! UID: ");
  Serial.println(uidString);

  // Send the UID to the Backend
  sendAttendanceRequest(uidString);

  // Halt PICC to stop reading the same card multiple times immediately
  mfrc522.PICC_HaltA();
  // Stop encryption on PCD
  mfrc522.PCD_StopCrypto1();

  // Add a small delay before next scan
  delay(2000);
}

void sendAttendanceRequest(String uid) {
  if (WiFi.status() == WL_CONNECTED) {
    // delay for stability before WiFi transmission
    delay(100); 
    
    HTTPClient http;
    http.begin(serverUrl);
    http.addHeader("Content-Type", "application/json");

    // Create JSON Payload using ArduinoJson V7 format
    JsonDocument jsonDoc; 
    jsonDoc["uid"] = uid;
    String requestBody;
    serializeJson(jsonDoc, requestBody);

    Serial.println("Sending Request to Backend...");
    int httpResponseCode = http.POST(requestBody);

    if (httpResponseCode > 0) {
      String response = http.getString();
      Serial.print("HTTP Response Code: ");
      Serial.println(httpResponseCode);
      Serial.print("Server Response: ");
      Serial.println(response);
    } else {
      Serial.print("Error on sending POST: ");
      Serial.println(httpResponseCode);
    }

    http.end();
  } else {
    Serial.println("Error in WiFi connection");
  }
}
