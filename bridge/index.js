/**
 * medtech hardware bridge
 *
 *   ESP32  --USB serial (JSON lines)-->  este proceso  --WebSocket-->  Next.js UI
 *
 * Uso:
 *   node index.js              autodetecta el puerto del ESP32
 *   node index.js --list       lista los puertos serial disponibles y sale
 *   node index.js --fake       no usa hardware: genera datos de oxímetro simulados
 *   node index.js --port /dev/tty.usbmodem101
 *   node index.js --baud 115200
 */

import { WebSocketServer } from "ws";

const WS_PORT = 8080;
// Coincide con SERIAL_BAUD de los sketches en firmware/. A 9600 el array
// signal[] de la pletismografía no entra en el ancho de banda.
const DEFAULT_BAUD = 115200;
const RECONNECT_MS = 2000;

// ── args ──────────────────────────────────────────────────────────────────────

const argv = process.argv.slice(2);
const flag = (name) => argv.includes(name);
const value = (name, fallback) => {
  const i = argv.indexOf(name);
  return i !== -1 && argv[i + 1] ? argv[i + 1] : fallback;
};

const FAKE = flag("--fake");
const PORT_PATH = value("--port", null);
const BAUD = Number(value("--baud", DEFAULT_BAUD));

// ── serialport se carga sólo si hace falta ────────────────────────────────────
// Así `--fake` funciona sin tener el módulo nativo compilado.

async function loadSerial() {
  try {
    const [{ SerialPort }, { ReadlineParser }] = await Promise.all([
      import("serialport"),
      import("@serialport/parser-readline"),
    ]);
    return { SerialPort, ReadlineParser };
  } catch {
    console.error(
      "Falta serialport. Instalá en bridge/:\n" +
        "  npm install serialport @serialport/parser-readline ws\n" +
        "O probá sin hardware con:  node index.js --fake"
    );
    process.exit(1);
  }
}

// Los adaptadores USB-serial habituales en macOS. El ESP32-S3 con USB nativo
// aparece como usbmodem; los clones con CH340/CP2102 como usbserial/wchusbserial.
const USB_HINT = /(usbmodem|usbserial|wchusbserial|SLAB_USBtoUART)/i;

async function findPort(SerialPort) {
  const ports = await SerialPort.list();
  return ports.find((p) => USB_HINT.test(p.path)) ?? null;
}

async function listPorts() {
  const { SerialPort } = await loadSerial();
  const ports = await SerialPort.list();
  if (!ports.length) {
    console.log("No hay puertos serial. ¿Está el ESP32 conectado con un cable de DATOS?");
    return;
  }
  for (const p of ports) {
    const tag = USB_HINT.test(p.path) ? "  <- probablemente el ESP32" : "";
    console.log(`${p.path}${tag}`);
    if (p.manufacturer) console.log(`   fabricante: ${p.manufacturer}`);
    if (p.vendorId) console.log(`   vid:pid: ${p.vendorId}:${p.productId ?? "?"}`);
  }
}

// ── WebSocket ────────────────────────────────────────────────────────────────

const wss = new WebSocketServer({ port: WS_PORT });
let lastPayload = null;

wss.on("listening", () => {
  console.log(`WebSocket escuchando en ws://localhost:${WS_PORT}`);
});

wss.on("connection", (client) => {
  console.log(`UI conectada (${wss.clients.size} cliente/s)`);
  // Un cliente nuevo no espera hasta la próxima muestra para mostrar algo.
  if (lastPayload) client.send(lastPayload);
  client.on("error", () => {});
});

wss.on("error", (err) => {
  if (err.code === "EADDRINUSE") {
    console.error(`El puerto ${WS_PORT} ya está en uso. ¿Hay otro bridge corriendo?`);
    process.exit(1);
  }
  console.error("WebSocket error:", err.message);
});

function broadcast(data) {
  lastPayload = JSON.stringify(data);
  for (const client of wss.clients) {
    if (client.readyState === 1) client.send(lastPayload);
  }
}

// ── modo fake: probar toda la cadena sin hardware ────────────────────────────

function startFake() {
  console.log("Modo --fake: generando datos de oxímetro (sin hardware)");
  let spo2 = 98;
  let bpm = 72;
  let phase = 0;

  setInterval(() => {
    spo2 = Math.min(100, Math.max(94, spo2 + (Math.random() - 0.5)));
    bpm = Math.min(100, Math.max(58, bpm + (Math.random() - 0.5) * 3));
    phase += 0.6;
    const signal = Array.from({ length: 4 }, (_, i) =>
      Number(((Math.sin(phase + i * 0.5) + 1) / 2).toFixed(2))
    );
    broadcast({ spo2: Math.round(spo2), bpm: Math.round(bpm), signal });
  }, 250);
}

// ── modo real: serial ────────────────────────────────────────────────────────

async function startSerial() {
  const { SerialPort, ReadlineParser } = await loadSerial();

  let announcedMissing = false;
  let badLines = 0;

  const connect = async () => {
    let path = PORT_PATH;

    if (!path) {
      const found = await findPort(SerialPort);
      if (!found) {
        if (!announcedMissing) {
          console.log(
            "Esperando el ESP32... (conectalo por USB; `npm run ports` lista los puertos)"
          );
          announcedMissing = true;
        }
        setTimeout(connect, RECONNECT_MS);
        return;
      }
      path = found.path;
    }

    announcedMissing = false;
    const port = new SerialPort({ path, baudRate: BAUD }, (err) => {
      if (err) {
        console.error(`No pude abrir ${path}: ${err.message}`);
        setTimeout(connect, RECONNECT_MS);
      }
    });

    port.on("open", () => console.log(`Serial abierto: ${path} @ ${BAUD} baud`));

    port.pipe(new ReadlineParser({ delimiter: "\n" })).on("data", (line) => {
      const trimmed = line.trim();
      if (!trimmed) return;

      // Trazas de diagnóstico del firmware: se muestran pero no van a la UI.
      if (trimmed.startsWith("#")) {
        console.log(`  esp32: ${trimmed.slice(1).trim()}`);
        return;
      }

      try {
        const data = JSON.parse(trimmed);
        if (data.error) {
          console.error(`ESP32 reporta: ${data.error}`);
          return;
        }
        broadcast(data);
      } catch {
        // Arranque del ESP32, logs de debug, o basura por baud rate incorrecto.
        // Se avisa las primeras veces y después se calla para no inundar.
        if (++badLines <= 5) console.warn(`Línea no-JSON ignorada: ${trimmed.slice(0, 80)}`);
        if (badLines === 5) console.warn("(silenciando avisos de líneas inválidas)");
      }
    });

    port.on("error", (err) => console.error("Serial error:", err.message));

    port.on("close", () => {
      console.log("Serial desconectado, reintentando...");
      setTimeout(connect, RECONNECT_MS);
    });
  };

  connect();
}

// ── main ─────────────────────────────────────────────────────────────────────

if (flag("--list")) {
  wss.close();
  await listPorts();
} else if (FAKE) {
  startFake();
} else {
  await startSerial();
}

process.on("SIGINT", () => {
  console.log("\nCerrando bridge");
  wss.close(() => process.exit(0));
  setTimeout(() => process.exit(0), 500);
});
