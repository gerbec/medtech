"use client"

import { useEffect, useRef, useState } from "react"

export type HardwareStatus = "offline" | "live"

const WS_URL = process.env.NEXT_PUBLIC_HARDWARE_WS ?? "ws://localhost:8080"

const RECONNECT_MS = 2000
/** Sin muestras por más de esto, el hardware se considera caído. */
const STALE_MS = 3000

/**
 * Escucha el bridge serial->WebSocket (`bridge/index.js`).
 *
 * Devuelve `status: "offline"` mientras no haya hardware, para que el
 * componente pueda seguir con su simulación sin romperse.
 */
export function useHardware<T>(url: string = WS_URL) {
    const [data, setData] = useState<T | null>(null)
    const [status, setStatus] = useState<HardwareStatus>("offline")

    // El callback de staleness se reprograma en cada mensaje; guardarlo en un
    // ref evita reconectar el socket en cada render.
    const staleTimer = useRef<ReturnType<typeof setTimeout> | null>(null)

    useEffect(() => {
        let ws: WebSocket | null = null
        let reconnectTimer: ReturnType<typeof setTimeout> | null = null
        let closed = false

        const markStale = () => {
            staleTimer.current = setTimeout(() => setStatus("offline"), STALE_MS)
        }

        const connect = () => {
            if (closed) return

            try {
                ws = new WebSocket(url)
            } catch {
                reconnectTimer = setTimeout(connect, RECONNECT_MS)
                return
            }

            ws.onmessage = (event) => {
                try {
                    setData(JSON.parse(event.data) as T)
                    setStatus("live")
                    if (staleTimer.current) clearTimeout(staleTimer.current)
                    markStale()
                } catch {
                    // payload inválido, ignorar
                }
            }

            ws.onclose = () => {
                setStatus("offline")
                if (!closed) reconnectTimer = setTimeout(connect, RECONNECT_MS)
            }

            // onerror siempre viene seguido de onclose, que ya reintenta.
            ws.onerror = () => ws?.close()
        }

        connect()

        return () => {
            closed = true
            if (reconnectTimer) clearTimeout(reconnectTimer)
            if (staleTimer.current) clearTimeout(staleTimer.current)
            ws?.close()
        }
    }, [url])

    return { data, status, isLive: status === "live" }
}

/** Payload que emite el ESP32 en la Fase 1 (MAX30102). */
export type OximeterReading = {
    spo2?: number
    bpm?: number
    /** Muestras de pletismografía normalizadas 0..1 */
    signal?: number[]
}
