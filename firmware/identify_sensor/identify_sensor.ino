/**
 * identify_sensor — diagnóstico previo a la Fase 1
 *
 * La plaquita verde dice "MAX30100/30102" en el silkscreen porque el mismo PCB
 * se usa para los dos chips, y AMBOS responden en la dirección I2C 0x57.
 * Un escaneo de bus no los distingue: hay que leer el registro PART_ID (0xFF).
 *
 *   0x15 -> MAX30102  (librería SparkFun MAX3010x, tiene SpO2 rojo + IR)
 *   0x11 -> MAX30100  (librería distinta, ver notas al final)
 *
 * Abrir el Monitor Serial a 115200.
 *
 * ── Arduino IDE, para el ESP32-S3-DevKitC-1 N16R8 ───────────────────────────
 *   Board:            "ESP32S3 Dev Module"
 *   Flash Size:       16MB (128Mb)
 *   PSRAM:            OPI PSRAM        <- el N16R8 lleva PSRAM octal
 *   USB CDC On Boot:  Enabled          <- SÓLO si usás el puerto USB nativo
 *
 * La placa tiene DOS puertos USB-C, y los DOS enumeran como /dev/tty.usbmodem*
 * (el CH343 es CDC), así que no se distinguen por el nombre del puerto:
 *   - "UART" (CH343, VID 0x1A86): usar este. Auto-reset por RTS y Serial sale
 *     sin tocar USB CDC On Boot.
 *   - "USB" (nativo del S3, VID 0x303A): necesita USB CDC On Boot = Enabled y
 *     modo carga a mano, si no Serial.print() no sale a ningún lado.
 *
 * Verificar cuál está conectado:
 *   ioreg -p IOUSB -l -w 0 | grep -E '"idVendor"|"USB Product Name"'
 */

#include <Wire.h>

// ── Pines I2C: descomentar el par que corresponda a tu placa ─────────────────
// ESP32-S3 DevKitC-1
#define I2C_SDA 8
#define I2C_SCL 9

// ESP32 WROOM-32 (DevKit clásico)
// #define I2C_SDA 21
// #define I2C_SCL 22

// ESP32-2432S028R (Cheap Yellow Display) — I2C libre en el conector CN1
// #define I2C_SDA 22
// #define I2C_SCL 27

#define SENSOR_ADDR 0x57
#define REG_REV_ID 0xFE
#define REG_PART_ID 0xFF

// OLED I2C típico (SSD1306/SH1106), por si aparece en el mismo bus
#define OLED_ADDR_A 0x3C
#define OLED_ADDR_B 0x3D

bool readRegister8(uint8_t addr, uint8_t reg, uint8_t *out) {
  Wire.beginTransmission(addr);
  Wire.write(reg);
  if (Wire.endTransmission(false) != 0) return false;  // sin STOP: repeated start
  if (Wire.requestFrom((int)addr, 1) != 1) return false;
  *out = Wire.read();
  return true;
}

void scanBus() {
  Serial.println("\n--- Escaneo del bus I2C ---");
  int found = 0;

  for (uint8_t addr = 1; addr < 127; addr++) {
    Wire.beginTransmission(addr);
    if (Wire.endTransmission() != 0) continue;

    found++;
    Serial.printf("  0x%02X", addr);
    if (addr == SENSOR_ADDR) Serial.print("  <- MAX30100 o MAX30102");
    else if (addr == OLED_ADDR_A || addr == OLED_ADDR_B) Serial.print("  <- OLED");
    Serial.println();
  }

  if (found == 0) {
    Serial.println("  (nada)");
    Serial.println("\nNo respondió ningún dispositivo. Chequear, en orden:");
    Serial.println("  1. VIN a 3.3V y GND al GND del ESP32 (medir con tester).");
    Serial.println("  2. SDA y SCL no invertidos, y en los GPIO definidos arriba.");
    Serial.println("  3. Soldaduras del header: continuidad pin <-> pad.");
    Serial.println("  4. Estas plaquitas suelen traer los pull-ups de I2C");
    Serial.println("     referenciados a 1.8V. Si 1-3 están bien, agregá pull-ups");
    Serial.println("     externos de 4k7 de SDA y SCL a 3.3V y volvé a probar.");
  }
}

void identifySensor() {
  uint8_t partId = 0, revId = 0;

  if (!readRegister8(SENSOR_ADDR, REG_PART_ID, &partId)) {
    Serial.println("\n0x57 no contestó PART_ID. Si tampoco apareció en el escaneo,");
    Serial.println("mirá la lista de chequeos de arriba.");
    return;
  }

  readRegister8(SENSOR_ADDR, REG_REV_ID, &revId);

  Serial.println("\n--- Identificación del sensor ---");
  Serial.printf("  PART_ID = 0x%02X\n", partId);
  Serial.printf("  REV_ID  = 0x%02X\n", revId);

  switch (partId) {
    case 0x15:
      Serial.println("  Chip: MAX30102");
      Serial.println("  Librería: \"SparkFun MAX3010x Pulse and Proximity Sensor\"");
      Serial.println("  Sirve para SpO2 real (LED rojo + infrarrojo).");
      break;
    case 0x11:
      Serial.println("  Chip: MAX30100");
      Serial.println("  OJO: la librería SparkFun MAX3010x NO sirve para este chip.");
      Serial.println("  Usar \"MAX30100lib\" (oxullo/Arduino-MAX30100).");
      break;
    default:
      Serial.println("  Chip desconocido. Pasame este PART_ID y lo resolvemos.");
      break;
  }
}

void setup() {
  Serial.begin(115200);
  delay(1500);  // que el Monitor Serial alcance a enganchar el arranque

  Serial.println("\n=== identify_sensor ===");
  Serial.printf("SDA=GPIO%d  SCL=GPIO%d\n", I2C_SDA, I2C_SCL);

  Wire.begin(I2C_SDA, I2C_SCL);
  Wire.setClock(100000);  // 100 kHz para el diagnóstico: más tolerante al cableado
}

// Se repite en vez de correr una sola vez en setup(): así el resultado se captura
// aunque el monitor serial engañche después del arranque.
void loop() {
  scanBus();
  identifySensor();

  Serial.println("\n--- repitiendo en 5s (Ctrl-C para salir) ---");
  delay(5000);
}
