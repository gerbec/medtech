"use client"

import { useState, useEffect, useRef } from "react"
import Link from "next/link"
import { ArrowLeft } from "lucide-react"
import { useHardware, type OximeterReading } from "@/lib/useHardware"

function clamp(v: number, min: number, max: number) {
    return Math.min(Math.max(v, min), max)
}
function jitter(v: number, d: number) {
    return v + (Math.random() - 0.5) * d * 2
}

const SEG_PATHS: Record<string, string> = {
    a: "M4,2 L26,2 L23,6 L7,6 Z",
    b: "M27,4 L27,24 L23,21 L23,7 Z",
    c: "M27,26 L27,46 L23,43 L23,29 Z",
    d: "M4,48 L26,48 L23,44 L7,44 Z",
    e: "M3,26 L3,46 L7,43 L7,29 Z",
    f: "M3,4 L3,24 L7,21 L7,7 Z",
    g: "M5,24 L7,22 L23,22 L25,24 L23,26 L7,26 Z",
}

const DIGIT_SEGMENTS: Record<string, string[]> = {
    "0": ["a", "b", "c", "d", "e", "f"],
    "1": ["b", "c"],
    "2": ["a", "b", "d", "e", "g"],
    "3": ["a", "b", "c", "d", "g"],
    "4": ["b", "c", "f", "g"],
    "5": ["a", "c", "d", "f", "g"],
    "6": ["a", "c", "d", "e", "f", "g"],
    "7": ["a", "b", "c"],
    "8": ["a", "b", "c", "d", "e", "f", "g"],
    "9": ["a", "b", "c", "d", "f", "g"],
}

function SegmentDigit({
    char, width = 30, height = 50,
    color = "#ffffff", dimColor = "#bcbcbe",
}: {
    char: string; width?: number; height?: number; color?: string; dimColor?: string
}) {
    const on = DIGIT_SEGMENTS[char] ?? []
    return (
        <svg width={width} height={height} viewBox="0 0 30 50">
            {Object.entries(SEG_PATHS).map(([seg, path]) => (
                <path
                    key={seg}
                    d={path}
                    fill={on.includes(seg) ? color : dimColor}
                    style={{ transition: "fill 0.15s ease" }}
                />
            ))}
        </svg>
    )
}

function SegmentNumber({
    value, digits = 3, color = "#ffffff", dimColor = "#333", digitWidth = 30, digitHeight = 50,
}: {
    value: number; digits?: number; color?: string; dimColor?: string; digitWidth?: number; digitHeight?: number
}) {
    const str = String(value).padStart(digits, " ")
    return (
        <div className="flex items-end gap-0.5">
            {str.split("").map((ch, i) => (
                <SegmentDigit
                    key={i} char={ch === " " ? "" : ch}
                    width={digitWidth} height={digitHeight}
                    color={color} dimColor={dimColor}
                />
            ))}
        </div>
    )
}

function BatteryIcon({ level = 100 }: { level?: number }) {
    const fill = clamp(level, 0, 100) / 100
    return (
        <svg width="20" height="11" viewBox="0 0 22 12">
            <rect x="0" y="1" width="19" height="10" rx="2" fill="none" stroke="#999" strokeWidth="1.2" />
            <rect x="19.5" y="3.5" width="2" height="5" rx="1" fill="#999" />
            <rect x="1.5" y="2.5" width={Math.round(16 * fill)} height="7" rx="1"
                fill={fill > 0.3 ? "#4ade80" : "#ef4444"} />
        </svg>
    )
}

function HeartIcon({ size = 12, color = "#ef4444", beating = false }: {
    size?: number; color?: string; beating?: boolean
}) {
    return (
        <svg
            width={size} height={size} viewBox="0 0 24 24"
            style={{ transform: beating ? "scale(1.2)" : "scale(1)", transition: "transform 0.1s ease" }}
        >
            <path
                d="M12,21 C12,21 3,14 3,8 C3,5.2 5.2,3 8,3 C9.8,3 11.3,3.9 12,5 C12.7,3.9 14.2,3 16,3 C18.8,3 21,5.2 21,8 C21,14 12,21 12,21 Z"
                fill={color}
            />
        </svg>
    )
}

function PlethBars({ active }: { active: number }) {
    const bars = [10, 16, 22, 28, 34]
    return (
        <div className="flex items-end gap-[3px]">
            {bars.map((h, i) => (
                <div
                    key={i}
                    className="w-[6px] rounded-[2px] transition-all duration-200"
                    style={{
                        height: h,
                        backgroundColor: i < active ? "#ffffff" : "#b4b4b8",
                    }}
                />
            ))}
        </div>
    )
}

const SPO2_ZONES = [
    { label: "Normal", color: "#22c55e", range: "95–100%" },
    { label: "Low", color: "#eab308", range: "90–94%" },
    { label: "Critical", color: "#ef4444", range: "< 90%" },
]

function getSpo2Zone(spo2: number) {
    if (spo2 >= 95) return SPO2_ZONES[0]
    if (spo2 >= 90) return SPO2_ZONES[1]
    return SPO2_ZONES[2]
}

export default function OximeterPage() {
    const [spo2, setSpo2] = useState(99)
    const [pr, setPr] = useState(78)
    const [measuring, setMeasuring] = useState(false)
    const [bars, setBars] = useState(4)
    const [beat, setBeat] = useState(false)

    const { data, isLive } = useHardware<OximeterReading>()

    const spo2Ref = useRef(spo2)
    const prRef = useRef(pr)
    useEffect(() => { spo2Ref.current = spo2 }, [spo2])
    useEffect(() => { prRef.current = pr }, [pr])

    // Hardware real (ESP32 + MAX30102 vía bridge/index.js).
    useEffect(() => {
        if (!data) return
        if (data.spo2 !== undefined) setSpo2(clamp(Math.round(data.spo2), 0, 100))
        if (data.bpm !== undefined) setPr(clamp(Math.round(data.bpm), 0, 250))
        if (data.signal?.length) {
            const peak = Math.max(...data.signal)
            setBars(clamp(Math.round(peak * 5), 1, 5))
        }
        setMeasuring(false)
    }, [data])

    useEffect(() => {
        if (isLive) return
        const id = setInterval(() => setBars(Math.random() > 0.3 ? 4 : 3), 700)
        return () => clearInterval(id)
    }, [isLive])

    useEffect(() => {
        const bpm = prRef.current
        const interval = Math.round(60000 / bpm)
        const id = setInterval(() => {
            setBeat(true)
            setTimeout(() => setBeat(false), 120)
        }, interval)
        return () => clearInterval(id)
    }, [pr])

    useEffect(() => {
        if (isLive) return
        const id = setInterval(() => {
            setMeasuring(true)
            setTimeout(() => {
                setSpo2(clamp(Math.round(jitter(spo2Ref.current, 1)), 92, 100))
                setPr(clamp(Math.round(jitter(prRef.current, 3)), 52, 105))
                setMeasuring(false)
            }, 1400)
        }, 5000)
        return () => clearInterval(id)
    }, [isLive])

    const zone = getSpo2Zone(spo2)

    return (
        <div className="max-w-5xl mx-auto px-6 py-12">
            <Link
                href="/"
                className="inline-flex items-center gap-1.5 text-xs text-muted-foreground hover:text-foreground transition-colors mb-8"
            >
                <ArrowLeft className="w-3.5 h-3.5" />
                Back
            </Link>

            <div className="mb-8">
                <h1 className="font-montserrat text-3xl font-bold">
                    Pulse Oximeter
                </h1>
                <p className="mt-2 text-sm text-muted-foreground max-w-xl">
                    Fingertip pulse oximeter UI. Replicates the LCD display, plethysmography
                    signal bars, and battery indicator of a consumer device. Simulates live SpO₂
                    and pulse rate readings.
                </p>
            </div>

            <div className="flex justify-center">
                <div
                    className="relative select-none"
                    style={{
                        background: "linear-gradient(160deg, #e2e2e4 0%, #d6d6d8 50%, #ccccce 100%)",
                        borderRadius: 32,
                        padding: "24px 20px 28px",
                        width: 210,
                        boxShadow: [
                            "0 0 0 1px #bebebc",
                            "0 2px 0 2px #b8b8ba",
                            "0 28px 70px rgba(0,0,0,0.42)",
                            "inset 0 1px 0 rgba(255,255,255,0.75)",
                            "inset 0 -2px 4px rgba(0,0,0,0.18)",
                        ].join(", "),
                    }}
                >
                    <p className="text-center font-mono text-xs tracking-widest mb-4" style={{ color: "#a0a0a2" }}>
                        Oximeter
                    </p>

                    <div
                        style={{
                            background: "linear-gradient(170deg, #111 0%, #222 100%)",
                            borderRadius: 20,
                            padding: "14px 14px 18px",
                            boxShadow: "inset 0 2px 10px rgba(0,0,0,0.18), inset 0 -1px 2px rgba(255,255,255,0.25)",
                        }}
                    >
                        <div className="flex items-center justify-between mb-0.5">
                            <span className="font-mono text-[11px] font-semibold" style={{ color: "#888" }}>
                                SpO₂%
                            </span>
                            <BatteryIcon level={72} />
                        </div>

                        <div className="flex justify-end mb-5">
                            {measuring ? (
                                <div className="opacity-20">
                                    <SegmentNumber value={888} digits={3} digitWidth={30} digitHeight={50} />
                                </div>
                            ) : (
                                <SegmentNumber value={spo2} digits={3} digitWidth={30} digitHeight={50} />
                            )}
                        </div>

                        <div className="flex items-center gap-1.5 mb-1">
                            <HeartIcon size={12} color="#ef4444" beating={beat} />
                            <span className="font-mono text-[11px] font-semibold" style={{ color: "#888" }}>
                                PR bpm
                            </span>
                        </div>

                        <div className="flex items-end justify-between">
                            <PlethBars active={measuring ? 0 : bars} />
                            {measuring ? (
                                <div className="opacity-25">
                                    <SegmentNumber value={88} digits={2} digitWidth={30} digitHeight={50} />
                                </div>
                            ) : (
                                <SegmentNumber value={pr} digits={2} digitWidth={30} digitHeight={50} />
                            )}
                        </div>
                    </div>

                    <div className="flex justify-center mt-4 h-4">
                        {(isLive || measuring) && (
                            <div className="flex items-center gap-1.5">
                                <span className="w-1.5 h-1.5 rounded-full animate-pulse inline-block" style={{ backgroundColor: isLive ? "#38bdf8" : "#22c55e" }} />
                                <span className="font-mono text-[10px] tracking-widest" style={{ color: "#999" }}>
                                    {isLive ? "SENSOR" : "MEASURING"}
                                </span>
                            </div>
                        )}
                    </div>
                </div>
            </div>

            <div className="mt-10 max-w-xs mx-auto">
                <p className="text-xs font-mono uppercase tracking-widest text-muted-foreground mb-3 text-center">
                    SpO₂ Classification
                </p>
                <div className="flex flex-col gap-1.5">
                    {SPO2_ZONES.map((z) => (
                        <div key={z.label} className="flex items-center gap-3">
                            <div
                                className="w-3 h-3 rounded-sm shrink-0 transition-all duration-500"
                                style={{
                                    backgroundColor: zone.label === z.label ? z.color : z.color + "33",
                                    boxShadow: zone.label === z.label ? `0 0 6px ${z.color}` : "none",
                                }}
                            />
                            <span className="font-mono text-xs" style={{ color: zone.label === z.label ? z.color : "#555" }}>
                                {z.label}
                            </span>
                            <span className="font-mono text-xs" style={{ color: "#444" }}>{z.range}</span>
                        </div>
                    ))}
                </div>
            </div>
        </div>
    )
}
