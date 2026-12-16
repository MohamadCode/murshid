// Murshid – ESP32 panic button + occupancy (PIR) sensor
// Board: ESP32 DevKit. Button on GPIO 0 (BOOT) or GPIO 14 to GND. PIR sensor OUT on GPIO 27.
#include <WiFi.h>
#include <HTTPClient.h>

const char* WIFI_SSID = "YOUR_WIFI";
const char* WIFI_PASS = "YOUR_PASSWORD";
const char* SERVER    = "https://your-app.vercel.app/api/iot/ingest"; // or http://<PC-IP>:3000/api/iot/ingest
const char* DEVICE_KEY = "murshid-iot-demo-key";                     // must match IOT_DEVICE_KEY
const char* PANIC_ID  = "PANIC-B40";
const char* OCC_ID    = "OCC-B40-S1";

const int BUTTON_PIN = 14;
const int PIR_PIN = 27;
int visitors = 0;
unsigned long lastSend = 0;

void post(String json) {
  if (WiFi.status() != WL_CONNECTED) return;
  HTTPClient http;
  http.begin(SERVER);
  http.addHeader("Content-Type", "application/json");
  http.addHeader("x-device-key", DEVICE_KEY);
  int code = http.POST(json);
  Serial.printf("POST %d\n", code);
  http.end();
}

void setup() {
  Serial.begin(115200);
  pinMode(BUTTON_PIN, INPUT_PULLUP);
  pinMode(PIR_PIN, INPUT);
  WiFi.begin(WIFI_SSID, WIFI_PASS);
  while (WiFi.status() != WL_CONNECTED) { delay(500); Serial.print("."); }
  Serial.println("\nWiFi connected");
}

void loop() {
  if (digitalRead(BUTTON_PIN) == LOW) {
    post(String("{\"device_id\":\"") + PANIC_ID + "\",\"type\":\"panic\",\"value\":{\"battery\":100}}");
    delay(3000); // debounce
  }
  if (digitalRead(PIR_PIN) == HIGH) { visitors++; delay(1500); }
  if (millis() - lastSend > 30000) { // every 30s
    post(String("{\"device_id\":\"") + OCC_ID + "\",\"type\":\"occupancy\",\"value\":{\"count\":" + visitors + "}}");
    lastSend = millis();
    visitors = max(0, visitors - 2); // simple decay (people leaving)
  }
  delay(50);
}
