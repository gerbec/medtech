/**
 * oximeter_max30100 — Fase 1 del bridge hardware (variante MAX30100)
 *
 * Usar SÓLO si identify_sensor.ino reportó PART_ID = 0x11 (MAX30100).
 * Si reportó 0x15, el chip es un MAX30102: usar firmware/oximeter_max30102.
 *
 * Emite el mismo JSON que la variante 30102, así el bridge y la UI no cambian:
 *   {"spo2":98,"bpm":72,"signal":[0.10,0.42,0.83,0.61]}
 *
 * Librerías (Arduino IDE > Gestor de librerías):
 *   - "MAX30100lib" de OXullo Intersecans
 *   - "ArduinoJson" (v7)
 *
 * Nota: el MAX30100 es el chip viejo y su SpO2 es notoriamente menos estable
 * que el del 30102 (le falta cancelación de ambiente). Si los valores saltan
 * mucho, no es la soldadura: es el chip.
 */

#include <Wire.h>
#include "MAX30100_PulseOximeter.h"
#include <ArduinoJson.h>

// ── Pines I2C: descomentar el par de tu placa ────────────────────────────────
// ESP32-S3 DevKitC-1
#define I2C_SDA 8
#define I2C_SCL 9

// ESP32 WROOM-32 (DevKit clásico)
// #define I2C_SDA 21
// #define I2C_SCL 22

// ESP32-2432S028R (Cheap Yellow Display) — conector CN1
// #define I2C_SDA 22
// #define I2C_SCL 27

#define SERIAL_BAUD 115200
#define REPORT_MS 250

PulseOximeter pox;

uint32_t lastReport = 0;
volatile bool beatFlag = false;

// La librería mantiene su propio filtro interno; para las barras de
// pletismografía alcanza con el envolvente de los latidos detectados.
float pleth[4] = {0, 0, 0, 0};

void onBeatDetected() {
  beatFlag = true;
}

void fail(const char *msg) {
  JsonDocument doc;
  doc["error"] = msg;
  serializeJson(doc, Serial);
  Serial.println();
}

/** Corre el array y mete el nuevo valor al final. */
void pushPleth(float v) {
  for (int i = 0; i < 3; i++) pleth[i] = pleth[i + 1];
  pleth[3] = v;
}

void setup() {
  Serial.begin(SERIAL_BAUD);
  delay(1000);

  // La librería llama Wire.begin() sin argumentos, que en el ESP32 usaría los
  // pines por defecto. Inicializando el bus antes, respeta estos GPIO.
  Wire.begin(I2C_SDA, I2C_SCL);

  if (!pox.begin()) {
    fail("MAX30100 no encontrado en 0x57");
    while (true) delay(1000);
  }

  pox.setIRLedCurrent(MAX30100_LED_CURR_7_6MA);
  pox.setOnBeatDetectedCallback(onBeatDetected);
}

void loop() {
  // pox.update() tiene que correr lo más seguido posible: es el que vacía la
  // FIFO del sensor. Cualquier delay() en el loop degrada la detección.
  pox.update();

  if (millis() - lastReport < REPORT_MS) return;
  lastReport = millis();

  const float bpm = pox.getHeartRate();
  const float spo2 = pox.getSpO2();

  // Un latido dentro de esta ventana levanta la barra; si no, decae.
  if (beatFlag) {
    beatFlag = false;
    pushPleth(1.0f);
  } else {
    pushPleth(pleth[3] * 0.5f);
  }

  JsonDocument doc;

  // Sin dedo apoyado la librería devuelve 0: no se emite, y la UI mantiene el
  // último valor bueno en lugar de mostrar ceros.
  if (bpm > 20 && bpm < 250) doc["bpm"] = (int)roundf(bpm);
  if (spo2 > 0 && spo2 <= 100) doc["spo2"] = (int)roundf(spo2);

  JsonArray signal = doc["signal"].to<JsonArray>();
  for (int i = 0; i < 4; i++) signal.add(roundf(pleth[i] * 100.0f) / 100.0f);

  serializeJson(doc, Serial);
  Serial.println();
}
