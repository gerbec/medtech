# Bitácora — Oxímetro de pulso: de UI simulada a hardware real

> Registro del proceso de conectar un sensor físico MAX30102 a la UI web de oxímetro
> del proyecto **medtech**, reemplazando los datos simulados con lecturas reales.
>
> **Fecha:** 30 de julio de 2026
> **Autor:** Alejandro Gerbec — Design Engineer, Buenos Aires
> **Estado:** Fase 1 funcionando de punta a punta

---

## 1. El problema

`medtech` es una colección open-source de interfaces de dispositivos médicos hechas
en React/Next.js: monitor de signos vitales, tensiómetro, glucómetro y oxímetro de
pulso. Todas replican el look de un equipo real —LCD de 7 segmentos, barras de
pletismografía, zonas de clasificación— pero mueven **números inventados**.

La pregunta que abre este proyecto es simple: *¿y si el número que muestra la
pantalla viniera de un dedo de verdad?*

Eso obliga a resolver una cadena completa que va del fotodiodo al DOM:

```mermaid
flowchart LR
    A["Dedo"] --> B["MAX30102<br/>sensor óptico"]
    B -->|"I²C"| C["ESP32-S3<br/>microcontrolador"]
    C -->|"USB Serial<br/>JSON @ 115200"| D["Mac<br/>bridge Node.js"]
    D -->|"WebSocket<br/>ws://localhost:8080"| E["Next.js<br/>UI del oxímetro"]
```

Cada flecha es un protocolo distinto y un modo de fallar distinto. La bitácora es,
en buena medida, el registro de esos fallos.

---

## 2. Cómo mide un oxímetro (para entender qué estamos cableando)

Un oxímetro de pulso no "mide oxígeno". Mide **cuánta luz absorbe tu dedo**, en dos
longitudes de onda distintas, y deduce el resto.

- La **hemoglobina oxigenada** (HbO₂) absorbe más infrarrojo (~940 nm).
- La **hemoglobina desoxigenada** (Hb) absorbe más luz roja (~660 nm).

El MAX30102 tiene los dos LEDs y un fotodiodo en el mismo encapsulado. Enciende cada
LED por turnos a 100 Hz y mide cuánta luz vuelve. La señal que obtiene tiene dos
componentes:

- **DC** — la absorción constante de piel, hueso y tejido. Es el 99%.
- **AC** — la variación con cada latido, cuando la arteria se dilata. Es ~1%.

El cociente de los cocientes AC/DC entre rojo e infrarrojo da la saturación. Y los
picos de la componente AC dan el pulso.

**Esto tiene una consecuencia directa en el código de la UI:** las barras de
pletismografía se escalan contra el mínimo y máximo de la ventana de muestras
actual, no contra un rango fijo. Si usáramos un rango fijo, esa componente AC del 1%
sería invisible y las barras no se moverían nunca.

---

## 3. Lista de materiales

### Lo que se usó en esta fase

| Componente | Detalle | Precio aprox. (ARS) |
| --- | --- | --- |
| **ESP32-S3-DevKitC-1** | Módulo marcado `ESP32-S3-N16R8`: 16 MB flash + 8 MB PSRAM octal, dual core 240 MHz, WiFi + BLE. Headers **sin soldar** | $25.000–40.000 |
| **Módulo MAX30102** | PCB verde, silkscreen `MAX30100/30102`, 7 pines. Header **ya soldado** de fábrica | $3.500–6.000 |
| **Cables dupont M-H** | 4 unidades, 20 cm | $3.000–4.500 (kit x120) |
| **Protoboard 830 puntos** | Se usa como plantilla para soldar, además de para el circuito | $2.500 |
| **Pin headers macho 2.54 mm** | 2 tiras de 22 pines para el ESP32 | $2.000–3.500 |
| **Cable USB-C de datos** | Tiene que ser de datos, no de sólo carga | $1.500–2.500 |

### Comprado pero todavía sin usar

| Componente | Detalle |
| --- | --- |
| **OLED I²C** | Silkscreen `DST-015`, 4 pines (`GND VCC SCL SDA`), controlador SSD1306/SH1106. Pads estañados, header sin soldar |

### Herramientas

Estación de soldadura (Yihua 936 o equivalente), estaño 63/37 de 0.8 mm, flux en
pasta, malla desoldadora, lupa LED con brazo, tester con función de continuidad,
alcohol isopropílico 99%.

### Software

| Herramienta | Versión |
| --- | --- |
| Arduino IDE 2 | 2.3.10 |
| arduino-cli | 1.5.1 |
| Core `esp32` de Espressif | 3.3.11 |
| Librería `SparkFun MAX3010x` | 1.1.2 |
| Librería `ArduinoJson` | 7.4.3 |
| Node.js | 24.11.0 |
| Next.js | 16.2.1 |

> El core de ESP32 **no viene** en el Boards Manager por defecto. Hay que agregar
> `https://espressif.github.io/arduino-esp32/package_esp32_index.json` en
> *Preferences → Additional boards manager URLs*. Son ~2.5 GB de toolchain.
>
> En macOS, `arduino-cli` y el IDE comparten el data dir (`~/Library/Arduino15`),
> así que el core se descarga una sola vez aunque instales los dos.

---

## 4. Qué se soldó y por qué

### El sensor: nada

El módulo MAX30102 vino con el header ya soldado, y —por suerte— **en la
orientación correcta**: pines hacia abajo, ventana óptica hacia arriba. Es la
orientación que importa, porque el módulo tiene que quedar clavado en el protoboard
con la cara del sensor expuesta para poder apoyar el dedo.

Soldarlo al revés es el error clásico, y desoldar 7 pines de un módulo con un
componente óptico sensible al calor es una tortura evitable.

### El ESP32: 44 juntas

Los through-holes vinieron pelados. Dos filas de 22 pines.

**Técnica usada:**

1. Clavar las dos tiras de headers macho en un protoboard y apoyar la placa encima.
   El protoboard da perpendicularidad perfecta y gratis — mejor que la tercera mano,
   que para esto estorba.
2. Soldar **las 4 esquinas primero**. Verificar que la placa quede al ras y sin
   inclinación. Recalentar y corregir si quedó torcida. Con 44 pines puestos, ya no
   se corrige.
3. Las 40 restantes: 320–330 °C, estaño 63/37, 1.5–2 s por junta. El estaño va al
   pad, no a la punta del soldador.
4. Los pines de **GND van a los planos internos** de la placa y chupan calor. Tardan
   más. No hay que subir la temperatura, hay que darles un segundo extra.
5. Cuidado con los **dos conectores USB-C**: están pegados a la fila inferior de
   pines y el plástico se deforma con el mango del soldador apoyado cerca.

**Verificación posterior:**

- Lupa: pasar una aguja entre pines buscando puentes.
- Tester en continuidad: confirmar que **3V3 y GND no estén unidos**. Este es el
  chequeo que evita quemar el sensor al enchufar.
- Volver a cargar el `smoke_test` y confirmar que la placa sigue arrancando.

### El OLED: pendiente

4 juntas. Se dejó para el final a propósito: la UI web ya cumple la función de
pantalla, y agregarlo al bus antes de que el sensor funcionara habría sumado una
variable más al debug.

---

## 5. Mapeo de conexiones

### El diagrama

```
    MAX30102 (PCB verde)                    ESP32-S3-DevKitC-1
   ┌──────────────────────┐              ┌─────────────────────┐
   │  ┌────────────────┐  │              │                     │
   │  │ ventana óptica │  │              │   [ESP32-S3-N16R8]  │
   │  │  LED rojo      │  │              │                     │
   │  │  LED IR        │  │              │                     │
   │  │  fotodiodo     │  │              │                     │
   │  └────────────────┘  │              │                     │
   │                      │              │                     │
   │  VIN ●───────────────┼──────────────┼──● 3V3              │
   │  SCL ●───────────────┼──────────────┼──● GPIO9   (I²C SCL)│
   │  SDA ●───────────────┼──────────────┼──● GPIO8   (I²C SDA)│
   │  INT ○   (sin usar)  │              │                     │
   │  IRD ○   (sin usar)  │              │                     │
   │  RD  ○   (sin usar)  │              │                     │
   │  GND ●───────────────┼──────────────┼──● GND              │
   └──────────────────────┘              └─────────────────────┘
                                          USB-C "UART" ──> Mac
```

### La tabla

| MAX30102 | ESP32-S3 | Por qué |
| --- | --- | --- |
| `VIN` | `3V3` | **No a 5V.** El módulo tiene regulador propio, pero alimentándolo a 3.3V los niveles lógicos del I²C quedan alineados con el ESP32 y se elimina la duda de si los pull-ups muerden |
| `GND` | `GND` | Referencia común. Sin esto el I²C no tiene contra qué comparar niveles |
| `SDA` | `GPIO8` | Línea de datos I²C. GPIO8 es el SDA por defecto del ESP32-S3 en el core de Arduino |
| `SCL` | `GPIO9` | Línea de reloj I²C. GPIO9 es el SCL por defecto |
| `INT` | — | Interrupción por dato nuevo. No se usa: el sketch hace polling de la FIFO |
| `IRD` / `RD` | — | Cátodos para LEDs externos. No aplican con los LEDs internos |

### Por qué I²C y no analógico

El MAX30102 no entrega una tensión proporcional a la luz: tiene un ADC de 18 bits
adentro, una FIFO de 32 muestras y registros de configuración para brillo de LED,
ancho de pulso y frecuencia de muestreo. Todo eso se habla por I²C, con el sensor en
la dirección `0x57`.

La ventaja secundaria: I²C es un bus. Los mismos dos cables van a soportar el OLED
(`0x3C`) sin agregar un solo pin.

### Por qué GPIO35, 36 y 37 están prohibidos

El módulo N16R8 usa **PSRAM octal**, que ocupa esos tres GPIO internamente. No están
disponibles aunque figuren en el silkscreen. Relevante para las fases 2 y 3, cuando
haya que conectar el sensor de presión y el de ECG.

---

## 6. Las pruebas: por qué en ese orden

La decisión de método más importante de todo el proceso fue **no soldar primero**.

El ESP32 se programa por USB con los headers sin poner. Si uno suelda 44 juntas y
después algo no anda, no tiene forma de saber si el problema es la placa, el
toolchain, el puerto USB o sus propias soldaduras. Cuatro variables, un solo
síntoma.

La secuencia separa esas variables una por una: cada prueba deja fija una parte de
la cadena antes de agregar la siguiente.

### Prueba 1 — `firmware/smoke_test`

**Cuándo:** antes de soldar nada. Sólo la placa y el cable USB-C.

**Qué valida:** que la placa arranca, que el core compila y sube, que el puerto USB
es el correcto, y que el módulo es realmente un N16R8.

**Resultado:**

```
=== smoke_test ===
Chip:      ESP32-S3 rev 2
Cores:     2 @ 240 MHz
Flash:     16 MB
PSRAM:     8 MB
```

Los 16 MB y 8 MB son el dato: confirman el N16R8 y que el FQBN está bien armado. El
LED RGB de la placa parpadea como confirmación visual sin depender del serial.

**Se repitió después de soldar**, como control: si sigue arrancando igual, las 44
juntas no rompieron nada.

### Prueba 2 — `firmware/identify_sensor`

**Cuándo:** con los headers soldados y el sensor cableado.

**Qué valida:** que el bus I²C funciona, que el cableado está bien, y —crítico—
**qué chip es realmente**.

El silkscreen del módulo dice `MAX30100/30102` porque el mismo PCB se fabrica para
los dos chips. Y **ambos responden en la dirección 0x57**, así que un escaneo de bus
no los distingue. El único dato duro es el registro `PART_ID` (`0xFF`):

| PART_ID | Chip | Librería |
| --- | --- | --- |
| `0x15` | MAX30102 | SparkFun MAX3010x |
| `0x11` | MAX30100 | oxullo/Arduino-MAX30100 |

No es un detalle académico: si hubiera sido un MAX30100, el `spo2_algorithm.h` que
usa el sketch **no existe** para ese chip y había que reescribir todo con otra
librería. Por eso se escribieron las dos variantes antes de saber el resultado.

**Resultado:**

```
--- Escaneo del bus I2C ---
  0x57  <- MAX30100 o MAX30102

--- Identificación del sensor ---
  PART_ID = 0x15
  REV_ID  = 0x03
  Chip: MAX30102
```

### Prueba 3 — `firmware/oximeter_max30102`

**Qué valida:** la medición real y el formato del protocolo.

**Resultado:**

```json
{"spo2":97,"bpm":166,"signal":[0,0,0.72,0.99]}
{"bpm":166,"signal":[0,0.72,0.99,0.98]}
{"spo2":100,"bpm":88,"signal":[0.96,0.87,0.82,0.88]}
```

### Prueba 4 — la cadena completa

Bridge levantado, cliente WebSocket de prueba conectado a `ws://localhost:8080`,
recibiendo los mensajes reenviados desde el serial. Dev server de Next.js
respondiendo `200` en `/oximeter`. Typecheck de TypeScript sin errores.

---

## 7. Los seis bugs (la parte interesante para la charla)

### 7.1 — Los dos puertos USB-C idénticos

**Síntoma:** `A fatal error occurred: Failed to connect to ESP32-S3: No serial data received.`

El DevKitC-1 tiene dos conectores USB-C pegados: `UART` (a través de un chip puente
CH343) y `USB` (el nativo del S3, GPIO19/20). Estábamos en el nativo, donde el
auto-reset por DTR/RTS no es confiable, así que esptool nunca encontró el bootloader.

**La trampa dentro de la trampa:** los dos enumeran en macOS como
`/dev/tty.usbmodem*`, porque el CH343 también es un dispositivo CDC. **El nombre del
puerto no los distingue.** Lo único que los separa es el vendor id USB:

```bash
ioreg -p IOUSB -l -w 0 | grep -E '"idVendor"|"USB Product Name"'
```

| VID | Fabricante | Puerto |
| --- | --- | --- |
| `0x1A86` (6790) | WCH — "USB Single Serial" | `UART` ✅ |
| `0x303A` (12346) | Espressif | `USB` nativo |

Escribí una heurística basada en el nombre del puerto, dio un falso positivo, y hubo
que reescribirla en base al VID.

### 7.2 — `getCpuFrequencyMHz` no existe

Es `getCpuFrequencyMhz`, con minúscula. Lo agarró el compilador en el primer intento.

Es un argumento a favor de tener `arduino-cli` además del IDE: permite compilar los
sketches sin round-trip por la interfaz gráfica.

### 7.3 — El monitor serial que se cerraba solo

`arduino-cli monitor` sale con código 0 inmediatamente si stdin no queda abierto.
Corriéndolo en background para capturar la salida, el log quedaba vacío y **parecía
que la placa no respondía**. La solución:

```bash
tail -f /dev/null | arduino-cli monitor -p /dev/cu.usbmodem... -c baudrate=115200 > serial.log
```

### 7.4 — Leer el puerto con `stty` deja el chip en reset

Intentando capturar el serial con `stty` + `cat`, salían cero bytes. La conclusión
apresurada fue "el sketch está roto".

En realidad el sketch venía funcionando perfecto. Abrir el puerto con esas
herramientas manipula las líneas DTR/RTS, que en esta placa están conectadas a `EN`
y `GPIO0` para el circuito de auto-reset — **el chip quedaba retenido en reset**.

Dos reglas que salieron de acá: usar siempre `arduino-cli monitor`, y usar
`/dev/cu.*` en vez de `/dev/tty.*` (el segundo bloquea esperando DCD).

### 7.5 — El cuelgue invisible

El sketch del oxímetro no imprimía absolutamente nada. Ni la primera traza.

Dos errores de diseño míos, combinados:

1. **El serial no se bufferea para lectores que llegan tarde.** Las trazas salían
   entre el segundo 1 y el 5 después del reset; el monitor enganchaba después y las
   perdía todas.
2. **Los estados de error terminaban en `while(true) delay(1000)`** — mudos. Un
   error silencioso es indistinguible de una placa colgada.

Las dos reglas que quedaron en el firmware:

```cpp
// 1. Margen para que el monitor enganche antes de las trazas
delay(3000);

// 2. Los errores se repiten para siempre, nunca callan
void halt(const char *msg) {
  while (true) { fail(msg); delay(2000); }
}
```

Con eso puesto, el bug real apareció en la primera corrida.

### 7.6 — `sensor.begin()` falla en el primer intento

**El bug de verdad.** Con las trazas arregladas:

```json
{"error":"MAX30102 no encontrado en 0x57"}
```

Pero el `identify_sensor` sí encontraba el chip, con los mismos pines y la misma
velocidad de bus. Leyendo el fuente de la librería, `begin()` hace exactamente lo
mismo que mi código de diagnóstico: `readRegister8` con repeated start.

La diferencia estaba en el **tiempo**. El MAX30102 todavía no terminó de arrancar
cuando la librería le pide el `PART_ID` inmediatamente después del reset de la
placa. `identify_sensor` nunca lo sufrió porque su escaneo de las 126 direcciones
del bus consume justo los milisegundos que faltaban.

La solución, diez líneas:

```cpp
bool ready = false;
for (int attempt = 1; attempt <= 10 && !ready; attempt++) {
  ready = sensor.begin(Wire, I2C_SPEED_STANDARD);
  if (!ready) { Serial.printf("# begin() fallo, intento %d/10\n", attempt); delay(500); }
}
```

**La moraleja para la charla:** el bug tardó una hora, y sólo unos minutos fueron
del bug en sí. El resto fue no poder verlo. La inversión que lo destrabó no fue
depurar más rápido — fue hacer que el firmware **hablara**.

---

## 8. El protocolo

El ESP32 emite una línea JSON por Serial a **115200 baud**:

```json
{"spo2":98,"bpm":72,"signal":[0.10,0.42,0.83,0.61]}
```

| Campo | Tipo | Notas |
| --- | --- | --- |
| `spo2` | int 0–100 | Sólo si hay dedo y la lectura es válida |
| `bpm` | int 20–250 | Sólo si hay dedo y la lectura es válida |
| `signal` | float[4] | Muestras de pletismografía normalizadas 0..1 |

Las líneas con prefijo `#` son trazas de diagnóstico: el bridge las loguea como
`esp32: ...` y no las reenvía a la UI.

**Por qué 115200 y no 9600:** el plan original decía 9600, que da unas 16 líneas por
segundo. Alcanza para SpO₂ y pulso, pero estrangula el array `signal[]` de la
pletismografía.

**Sin dedo apoyado** (IR < 50000) no se emiten `spo2` ni `bpm`, sólo `signal` en
cero. La UI mantiene el último valor bueno en vez de parpadear números sin sentido —
y como el mensaje llega igual, sigue sabiendo que el hardware está vivo.

---

## 9. El software

```
medtech/
├── firmware/
│   ├── smoke_test/            valida placa + toolchain, sin sensor
│   ├── identify_sensor/       escaneo I²C + PART_ID
│   ├── oximeter_max30102/     el sketch de producción
│   ├── oximeter_max30100/     variante por si el chip hubiera sido el otro
│   └── flash.sh               compila, sube y monitorea
├── bridge/
│   └── index.js               serial -> WebSocket
├── lib/
│   └── useHardware.ts         hook de React
└── app/oximeter/page.tsx      la UI
```

### `bridge/index.js`

Autodetecta el puerto por patrón de nombre, reintenta cada 2 s si el ESP32 no está
conectado o se desenchufa en caliente, y guarda el último payload para mandárselo a
un cliente que se conecta tarde. Tiene un modo `--fake` que genera datos sintéticos,
para poder desarrollar la UI sin hardware.

### `lib/useHardware.ts`

Hook de React con reconexión automática y **detección de datos viejos**: si pasan
más de 3 segundos sin mensajes, el estado vuelve a `offline`. Sin eso, desenchufar
el ESP32 dejaría la UI mostrando el último número para siempre, con cara de estar en
vivo.

### `app/oximeter/page.tsx`

El detalle de diseño que más me gusta de esta fase: **la simulación no se borró**.
Los `setInterval` que generaban los datos falsos siguen ahí, sólo que ahora se apagan
solos cuando entra hardware real:

```tsx
useEffect(() => {
  if (isLive) return   // el hardware manda, la simulación se calla
  const id = setInterval(...)
  return () => clearInterval(id)
}, [isLive])
```

Con el sensor conectado, el indicador dice `SENSOR` en azul. Sin hardware, la página
sigue funcionando exactamente como antes en cualquier navegador. Es la misma URL
pública, sin build condicional ni feature flag: **el hardware es un enhancement,
no un requisito**.

---

## 10. Estado y qué sigue

### Funcionando

- [x] Hardware comprado y verificado
- [x] Headers del ESP32 soldados (44 juntas)
- [x] Toolchain instalado
- [x] `smoke_test` — 16 MB flash / 8 MB PSRAM / 240 MHz
- [x] `identify_sensor` — `PART_ID = 0x15`, MAX30102 confirmado
- [x] `oximeter_max30102` — JSON real por Serial
- [x] Bridge serial → WebSocket verificado
- [x] UI conectada, con la simulación como fallback

### Pendiente

- [ ] Medición sostenida con el dedo apoyado y ajuste del brillo del LED. Las
      primeras capturas dieron `bpm` inestable (166, 214, 88) porque no había un
      dedo quieto. El primer parámetro a mover es el `0x1F` de `sensor.setup()`
- [ ] Soldar el header del OLED (4 juntas) y mostrar la lectura también ahí
- [ ] **Fase 2** — presión arterial: MPX5050DP + manguito
- [ ] **Fase 3** — ECG: AD8232 + electrodos descartables
- [ ] **Fase 4** — standalone con Raspberry Pi como hub

---

## 11. Cinco cosas que me llevo

1. **No soldar primero.** La placa se programa por USB sin headers. Veinte minutos
   de setup previo separan cuatro variables que después son un solo síntoma.

2. **Un error silencioso es peor que un error ruidoso.** El bug que costó una hora
   se resolvió en diez líneas. Lo caro fue no poder verlo.

3. **El silkscreen miente, los registros no.** El módulo decía `MAX30100/30102`.
   Sólo el registro `PART_ID` dice cuál es.

4. **La herramienta de diagnóstico también puede ser el bug.** Cero bytes en el
   puerto serial no significaba placa muerta: significaba que mi forma de leer el
   puerto dejaba el chip en reset.

5. **La simulación no se tira.** Que la UI funcione sin hardware no es una etapa
   previa que se descarta — es el fallback que la mantiene demostrable en cualquier
   navegador, en cualquier charla, sin llevar el sensor en el bolsillo.

---

*Bitácora del proyecto [medtech](https://github.com/gerbec/medtech) · UI en vivo:
[gerbec.com.ar/lab/oximeter](https://www.gerbec.com.ar/lab/oximeter)*
