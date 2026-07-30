/**
 * oximeter_max30102 — Fase 1 del bridge hardware
 *
 * Usar SÓLO si identify_sensor.ino reportó PART_ID = 0x15 (MAX30102).
 * Si reportó 0x11, el chip es un MAX30100: usar firmware/oximeter_max30100.
 *
 * Emite por Serial una línea JSON, que bridge/index.js reenvía por WebSocket:
 *   {"spo2":98,"bpm":72,"signal":[0.10,0.42,0.83,0.61]}
 *
 * Librerías (Arduino IDE > Gestor de librerías):
 *   - "SparkFun MAX3010x Pulse and Proximity Sensor Library"
 *   - "ArduinoJson" (v7)
 *
 * Placa: ESP32-S3-DevKitC-1 N16R8. Ver el encabezado de identify_sensor.ino
 * para la configuración del IDE y la diferencia entre los dos puertos USB-C.
 *
 * Cableado:
 *   MAX30102          ESP32-S3
 *   VIN        <->    3V3
 *   GND        <->    GND
 *   SDA        <->    GPIO8
 *   SCL        <->    GPIO9
 *   INT / IRD / RD    sin conectar
 */

#include <Wire.h>
#include "MAX30105.h"
#include "spo2_algorithm.h"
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

// El algoritmo de Maxim trabaja sobre una ventana de 100 muestras a 100 Hz (1 s).
// Cada vuelta descarta las 25 más viejas y toma 25 nuevas -> refresco de ~4 Hz.
#define WINDOW 100
#define REFRESH 25

// Por debajo de esto no hay dedo apoyado (el IR reflejado cae a casi nada).
#define FINGER_THRESHOLD 50000

// Con sampleAverage=4 a 100 Hz sale una muestra cada ~40 ms. 1 s de margen es de
// sobra: si se supera, el sensor dejó de llenar la FIFO y hay que reportarlo.
#define SAMPLE_TIMEOUT_MS 1000

MAX30105 sensor;

uint32_t irBuffer[WINDOW];
uint32_t redBuffer[WINDOW];

int32_t spo2;
int8_t validSpo2;
int32_t heartRate;
int8_t validHeartRate;

void fail(const char *msg) {
  JsonDocument doc;
  doc["error"] = msg;
  serializeJson(doc, Serial);
  Serial.println();
}

/**
 * Traza de diagnóstico. Va con prefijo "# " en vez de JSON para que el bridge la
 * descarte sin ruido y no la confunda con una lectura.
 */
void debug(const char *msg) {
  Serial.print("# ");
  Serial.println(msg);
}

/**
 * Estado terminal: repite el error para siempre en vez de quedarse callado.
 * Un `while(true) delay()` mudo es indistinguible de una placa colgada cuando el
 * monitor serial engancha después del arranque.
 */
void halt(const char *msg) {
  while (true) {
    fail(msg);
    delay(2000);
  }
}

#define SENSOR_ADDR 0x57
#define REG_PART_ID 0xFF

/** ACK crudo en 0x57, sin pasar por la librería. */
bool probeAck() {
  Wire.beginTransmission(SENSOR_ADDR);
  return Wire.endTransmission() == 0;
}

/** Lee PART_ID con Wire directo, igual que identify_sensor. */
int rawPartId() {
  Wire.beginTransmission(SENSOR_ADDR);
  Wire.write(REG_PART_ID);
  if (Wire.endTransmission(false) != 0) return -1;
  if (Wire.requestFrom((int)SENSOR_ADDR, 1) != 1) return -1;
  return Wire.read();
}

/**
 * Barre el bus. Además de diagnosticar, el tráfico que genera destraba esclavos
 * que quedaron a mitad de una transacción de una corrida anterior — que es lo que
 * hace identify_sensor sin querer, y por eso ahí sí aparece el sensor.
 */
int scanBus() {
  int found = 0;
  for (uint8_t addr = 1; addr < 127; addr++) {
    Wire.beginTransmission(addr);
    if (Wire.endTransmission() == 0) {
      found++;
      Serial.printf("# encontrado en 0x%02X\n", addr);
    }
  }
  return found;
}

/**
 * Lee una muestra con timeout. Sin el timeout, un sensor que no llena la FIFO
 * deja el sketch colgado en silencio, que es indistinguible de una placa muerta.
 */
bool readSample(uint32_t *red, uint32_t *ir) {
  const uint32_t start = millis();

  while (!sensor.available()) {
    sensor.check();
    if (millis() - start > SAMPLE_TIMEOUT_MS) return false;
  }

  *red = sensor.getRed();
  *ir = sensor.getIR();
  sensor.nextSample();
  return true;
}

/** Toma REFRESH muestras nuevas, corriendo la ventana hacia la izquierda. */
bool slideWindow() {
  for (int i = REFRESH; i < WINDOW; i++) {
    redBuffer[i - REFRESH] = redBuffer[i];
    irBuffer[i - REFRESH] = irBuffer[i];
  }

  for (int i = WINDOW - REFRESH; i < WINDOW; i++) {
    if (!readSample(&redBuffer[i], &irBuffer[i])) return false;
  }
  return true;
}

/**
 * Normaliza 4 muestras del IR a 0..1 para las barras de pletismografía.
 * Se escala contra el min/max de la ventana actual, no contra un rango fijo:
 * la componente AC del pulso es ~1% de la DC y con rango fijo no se vería.
 */
void fillSignal(JsonArray out) {
  uint32_t lo = UINT32_MAX, hi = 0;
  for (int i = 0; i < WINDOW; i++) {
    if (irBuffer[i] < lo) lo = irBuffer[i];
    if (irBuffer[i] > hi) hi = irBuffer[i];
  }

  const uint32_t span = (hi > lo) ? (hi - lo) : 1;
  const int step = WINDOW / 4;

  for (int i = 0; i < 4; i++) {
    const uint32_t sample = irBuffer[WINDOW - 1 - (3 - i) * step];
    const float norm = (float)(sample - lo) / (float)span;
    out.add(roundf(norm * 100.0f) / 100.0f);
  }
}

void setup() {
  Serial.begin(SERIAL_BAUD);

  // Margen generoso a propósito: da tiempo a enganchar el monitor serial antes de
  // que salgan las trazas. Sin esto, un cuelgue en setup() se ve como silencio.
  delay(3000);

  debug("arrancando");

  Wire.begin(I2C_SDA, I2C_SCL);
  Wire.setClock(100000);

  Serial.printf("# dispositivos en el bus: %d\n", scanBus());
  Serial.printf("# ACK en 0x57: %s\n", probeAck() ? "si" : "NO");
  Serial.printf("# PART_ID crudo: 0x%02X\n", rawPartId());

  // 100 kHz, no I2C_SPEED_FAST: con cables dupont largos y los pull-ups flojos de
  // estas plaquitas, 400 kHz es poco confiable.
  // Se reintenta porque el primer begin() puede pegarle a un sensor que todavía
  // no terminó de arrancar tras el reset de la placa.
  bool ready = false;
  for (int attempt = 1; attempt <= 10 && !ready; attempt++) {
    ready = sensor.begin(Wire, I2C_SPEED_STANDARD);
    if (!ready) {
      Serial.printf("# begin() fallo, intento %d/10\n", attempt);
      delay(500);
    }
  }
  if (!ready) {
    halt("MAX30102 no encontrado en 0x57");
  }
  debug("sensor detectado en 0x57");

  // El PART_ID confirma que no es un MAX30100 con este sketch cargado por error:
  // la librería SparkFun "arranca" igual pero después devuelve basura.
  if (sensor.readPartID() != 0x15) {
    halt("El chip no es un MAX30102: usar el sketch oximeter_max30100");
  }
  debug("PART_ID 0x15 confirmado");

  // Configuración recomendada por Maxim para SpO2:
  // ledMode 2 = rojo + IR, que es lo que necesita el algoritmo.
  sensor.setup(0x1F /* brillo LED */, 4 /* promediado */, 2 /* ledMode */,
               100 /* Hz */, 411 /* pulseWidth us */, 4096 /* rango ADC */);
  debug("configurado, llenando la primera ventana (~4s)");

  // Primera ventana completa antes del primer cálculo.
  for (int i = 0; i < WINDOW; i++) {
    if (!readSample(&redBuffer[i], &irBuffer[i])) {
      halt("El sensor no entrega muestras: FIFO vacia tras 1s");
    }
  }
  debug("ventana lista, emitiendo JSON");
}

void loop() {
  maxim_heart_rate_and_oxygen_saturation(irBuffer, WINDOW, redBuffer, &spo2,
                                         &validSpo2, &heartRate,
                                         &validHeartRate);

  const bool finger = irBuffer[WINDOW - 1] > FINGER_THRESHOLD;

  JsonDocument doc;

  // Sin dedo, o con lectura inválida, no se emiten spo2/bpm: la UI mantiene el
  // último valor bueno en lugar de parpadear números sin sentido.
  if (finger) {
    if (validSpo2 && spo2 > 0 && spo2 <= 100) doc["spo2"] = spo2;
    if (validHeartRate && heartRate > 20 && heartRate < 250) doc["bpm"] = heartRate;
  }

  JsonArray signal = doc["signal"].to<JsonArray>();
  if (finger) {
    fillSignal(signal);
  } else {
    for (int i = 0; i < 4; i++) signal.add(0);
  }

  serializeJson(doc, Serial);
  Serial.println();

  if (!slideWindow()) {
    fail("El sensor dejo de entregar muestras");
    delay(1000);
  }
}
