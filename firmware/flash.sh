#!/usr/bin/env bash
#
# Compila, sube y monitorea un sketch en el ESP32-S3-DevKitC-1 N16R8.
#
#   ./flash.sh smoke_test              compila, sube y abre el monitor
#   ./flash.sh identify_sensor
#   ./flash.sh oximeter_max30102
#
#   ./flash.sh smoke_test --compile    sólo compila, no sube
#   PORT=/dev/tty.usbmodem101 ./flash.sh smoke_test     forzar puerto
#   USB_NATIVE=1 ./flash.sh smoke_test                  usar el puerto USB nativo
#
# Por defecto asume el puerto USB-C rotulado "UART" (el que pasa por el chip
# puente). Si enchufás el rotulado "USB" (nativo del S3), exportá USB_NATIVE=1
# para que Serial salga por USB CDC; si no, no vas a ver nada en el monitor.

set -euo pipefail

cd "$(dirname "$0")"

SKETCH="${1:-smoke_test}"
BAUD=115200

FQBN="esp32:esp32:esp32s3:FlashSize=16M,PSRAM=opi,PartitionScheme=app3M_fat9M_16MB"
if [[ "${USB_NATIVE:-0}" == "1" ]]; then
    FQBN="${FQBN},CDCOnBoot=cdc"
fi

if [[ ! -d "$SKETCH" ]]; then
    echo "No existe el sketch '$SKETCH'. Disponibles:"
    for d in */; do [[ -f "${d}${d%/}.ino" ]] && echo "  ${d%/}"; done
    exit 1
fi

echo "==> Compilando $SKETCH"
arduino-cli compile --fqbn "$FQBN" "$SKETCH"

if [[ "${2:-}" == "--compile" ]]; then
    echo "==> Listo (sin subir)"
    exit 0
fi

# Los clones y el puente del DevKitC-1 aparecen con distintos prefijos en macOS.
PORT="${PORT:-$(ls /dev/tty.usbmodem* /dev/tty.usbserial* /dev/tty.wchusbserial* 2>/dev/null | head -1 || true)}"

if [[ -z "$PORT" ]]; then
    echo
    echo "No encontré ningún puerto serial. Chequeá:"
    echo "  - Que la placa esté enchufada y el cable sea de DATOS, no sólo de carga."
    echo "  - Cuál de los dos USB-C usaste (probá el otro)."
    echo "  - Para forzar el modo carga: mantener BOOT, pulsar RST, soltar BOOT."
    exit 1
fi

# No se puede deducir del nombre del puerto: el CH343 de esta placa enumera como
# usbmodem igual que el USB nativo. Lo que sí distingue es el vendor id USB.
#   0x303A (12346) Espressif  -> puerto USB nativo del S3
#   0x1A86 (6790)  WCH CH343  -> puerto UART, chip puente
#   0x10C4 (4292)  Silabs CP210x, 0x0403 (1027) FTDI -> también puentes
usb_vendors() {
    ioreg -p IOUSB -l -w 0 2>/dev/null | grep '"idVendor" =' | tr -dc '0-9\n'
}

VENDORS="$(usb_vendors || true)"
has_vendor() { grep -qx "$1" <<<"$VENDORS"; }

if ! has_vendor 6790 && ! has_vendor 4292 && ! has_vendor 1027 &&
   has_vendor 12346 && [[ "${USB_NATIVE:-0}" != "1" ]]; then
    echo
    echo "  ojo: el único dispositivo USB es Espressif (0x303A), o sea el puerto"
    echo "  USB nativo. Ahí el auto-reset no es confiable y Serial no sale."
    echo "  Opción A (recomendada): mové el cable al otro USB-C, el rotulado UART."
    echo "  Opción B: USB_NATIVE=1 $0 $SKETCH"
    echo "            + modo carga a mano: mantener BOOT, pulsar RST, soltar BOOT."
    echo
fi

echo "==> Subiendo a $PORT"
arduino-cli upload -p "$PORT" --fqbn "$FQBN" "$SKETCH"

echo "==> Monitor a $BAUD baud (Ctrl-C para salir)"
sleep 1
arduino-cli monitor -p "$PORT" -c baudrate=$BAUD
