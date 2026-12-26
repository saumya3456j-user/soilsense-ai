export interface HardwarePinout {
  pin: string;
  sensor: string;
  type: string;
  description: string;
  operatingVoltage: string;
}

export const HARDWARE_PINOUTS: HardwarePinout[] = [
  { pin: 'GPIO 34 (ADC1_CH6)', sensor: 'Capacitive Soil Moisture v1.2', type: 'Analog Input', description: 'Measures dielectric permittivity in soil', operatingVoltage: '3.3V' },
  { pin: 'GPIO 4', sensor: 'DHT22 / AM2302 Sensor', type: 'Digital One-Wire', description: 'Measures ambient air temp & relative humidity', operatingVoltage: '3.3V - 5.0V' },
  { pin: 'GPIO 35 (ADC1_CH7)', sensor: 'Analog pH Sensor Probe Kit', type: 'Analog Input', description: 'Measures hydrogen-ion soil acidity/alkalinity', operatingVoltage: '5.0V (divider to 3.3V)' },
  { pin: 'GPIO 2', sensor: 'Built-in Status LED', type: 'Digital Output', description: 'Blinks during telemetry transmission', operatingVoltage: 'Internal' },
  { pin: 'VIN / 5V & GND', sensor: 'Power Distribution Rail', type: 'Power', description: 'Li-Ion battery with TP4056 or USB 5V rail', operatingVoltage: '3.7V - 5V' },
];

export const ARDUINO_ESP32_CODE = `/**
 * SoilSense AI - ESP32 IoT Node Firmware
 * Collects Soil Moisture, Temperature, Humidity, and pH
 * Transmits JSON payload over Wi-Fi to SoilSense AI REST API
 */

#include <WiFi.h>
#include <HTTPClient.h>
#include <DHT.h>
#include <ArduinoJson.h> // ArduinoJson v6+

// --- Wi-Fi Configuration ---
const char* ssid = "YOUR_WIFI_SSID";
const char* password = "YOUR_WIFI_PASSWORD";

// --- SoilSense AI API Endpoint ---
const char* serverEndpoint = "https://api.soilsense.ai/v1/telemetry";
const char* deviceApiKey = "SOILSENSE_NODE_01_SEC_KEY";

// --- Hardware Pin Allocations ---
#define DHTPIN 4
#define DHTTYPE DHT22
#define SOIL_MOISTURE_PIN 34
#define PH_PIN 35
#define STATUS_LED 2

DHT dht(DHTPIN, DHTTYPE);

// Calibration Constants
const int AirValue = 3200;    // Calibration: sensor value in dry air
const int WaterValue = 1350;  // Calibration: sensor value submerged in water
const float PH_CALIBRATION_OFFSET = 0.00;

void setup() {
  Serial.begin(115200);
  pinMode(STATUS_LED, OUTPUT);
  dht.begin();

  Serial.println("[SoilSense] Booting ESP32 Agriculture Node...");

  WiFi.begin(ssid, password);
  while (WiFi.status() != WL_CONNECTED) {
    delay(500);
    Serial.print(".");
    digitalWrite(STATUS_LED, !digitalRead(STATUS_LED));
  }
  digitalWrite(STATUS_LED, HIGH);
  Serial.println("\\n[SoilSense] Connected to Wi-Fi. IP: " + WiFi.localIP().toString());
}

float readSoilMoisture() {
  int rawValue = analogRead(SOIL_MOISTURE_PIN);
  float percentage = map(rawValue, AirValue, WaterValue, 0, 100);
  return constrain(percentage, 0.0, 100.0);
}

float readSoilPH() {
  int rawADC = analogRead(PH_PIN);
  float voltage = (rawADC / 4095.0) * 3.3;
  // Standard analog pH slope: pH 7 = 2.5V, approx 3.5 pH units per Volt
  float phValue = 7.0 + ((2.5 - voltage) / 0.18) + PH_CALIBRATION_OFFSET;
  return constrain(phValue, 3.5, 9.5);
}

void loop() {
  float temp = dht.readTemperature();
  float humidity = dht.readHumidity();
  float moisture = readSoilMoisture();
  float ph = readSoilPH();

  if (isnan(temp) || isnan(humidity)) {
    Serial.println("[SoilSense Warning] Failed to read from DHT sensor!");
    temp = 25.0;
    humidity = 60.0;
  }

  // Construct JSON Payload matching SoilSense AI Schema
  StaticJsonDocument<256> doc;
  doc["deviceId"] = "ESP32-NODE-01";
  doc["temperature"] = serialized(String(temp, 1));
  doc["humidity"] = serialized(String(humidity, 1));
  doc["soilMoisture"] = serialized(String(moisture, 1));
  doc["ph"] = serialized(String(ph, 2));
  doc["batteryLevel"] = 87;
  doc["wifiRssi"] = WiFi.RSSI();

  String jsonString;
  serializeJson(doc, jsonString);

  if (WiFi.status() == WL_CONNECTED) {
    HTTPClient http;
    http.begin(serverEndpoint);
    http.addHeader("Content-Type", "application/json");
    http.addHeader("X-API-Key", deviceApiKey);

    int httpResponseCode = http.POST(jsonString);
    Serial.printf("[SoilSense] Telemetry Sent. Response code: %d\\n", httpResponseCode);
    http.end();
  }

  // Transmit every 10 seconds (or sleep using ESP.deepSleep)
  delay(10000);
}
`;
