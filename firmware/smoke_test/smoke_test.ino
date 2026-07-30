/**
 * smoke_test — validar placa + toolchain ANTES de soldar nada
 *
 * No necesita headers, sensor ni cables: sólo el ESP32-S3 y el cable USB-C.
 * Sirve para separar las variables antes de soldar 44 pines:
 *   1. La placa arranca y no está muerta.
 *   2. El core ESP32 está bien instalado y compila.
 *   3. Estás usando el puerto USB correcto y ves Serial.
 *
 * Si esto no funciona, el problema NO es la soldadura.
 *
 * ── Arduino IDE, ESP32-S3-DevKitC-1 N16R8 ───────────────────────────────────
 *   Board:            "ESP32S3 Dev Module"
 *   Flash Size:       16MB (128Mb)
 *   PSRAM:            OPI PSRAM
 *   USB CDC On Boot:  Enabled, sólo si usás el puerto USB nativo
 *
 * Monitor Serial a 115200. Si no ves nada:
 *   - Probá el OTRO puerto USB-C de la placa.
 *   - Si estás en el nativo, activá USB CDC On Boot y recompilá.
 *   - Para forzar el modo carga: mantener BOOT, pulsar RST, soltar BOOT.
 */

#define SERIAL_BAUD 115200

void setup() {
  Serial.begin(SERIAL_BAUD);
  delay(1500);  // que el Monitor Serial enganche el arranque

  Serial.println("\n=== smoke_test ===");
  Serial.printf("Chip:      %s rev %d\n", ESP.getChipModel(), ESP.getChipRevision());
  Serial.printf("Cores:     %d @ %d MHz\n", ESP.getChipCores(), getCpuFrequencyMhz());
  Serial.printf("Flash:     %d MB\n", ESP.getFlashChipSize() / (1024 * 1024));
  Serial.printf("PSRAM:     %d MB\n", ESP.getPsramSize() / (1024 * 1024));

  // El N16R8 tiene que reportar 16 MB de flash y 8 MB de PSRAM. Si PSRAM sale
  // en 0, falta poner PSRAM = "OPI PSRAM" en el IDE.
  if (ESP.getPsramSize() == 0) {
    Serial.println("\n  ojo: PSRAM en 0. Tools > PSRAM > OPI PSRAM");
  }

  Serial.println("\nTodo OK. El LED RGB debería estar parpadeando.");
  Serial.println("Recién ahora tiene sentido soldar los headers.");
}

void loop() {
  // El DevKitC-1 trae un WS2812 en placa (GPIO48 en la v1.1; en algunas
  // revisiones es el 38). neopixelWrite() viene en el core, sin librerías.
#ifdef RGB_BUILTIN
  neopixelWrite(RGB_BUILTIN, 16, 0, 0);
  delay(400);
  neopixelWrite(RGB_BUILTIN, 0, 16, 0);
  delay(400);
  neopixelWrite(RGB_BUILTIN, 0, 0, 16);
  delay(400);
  neopixelWrite(RGB_BUILTIN, 0, 0, 0);
  delay(400);
#else
  delay(1000);
#endif

  Serial.printf("vivo — uptime %lus\n", millis() / 1000);
}
