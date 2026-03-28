"use client"

import { useState, useEffect, useRef } from "react"
import Link from "next/link"
import { ArrowLeft } from "lucide-react"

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

interface SegmentDigitProps {
    char: string
    width?: number
    height?: number
    color?: string
    dimColor?: string
}

function SegmentDigit({ char, width = 30, height = 50, color = "#e8e8e8", dimColor = "#1a1a1a" }: SegmentDigitProps) {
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

function SegmentNumber({ value, digits = 3, color = "#e8e8e8", digitWidth = 28, digitHeight = 46 }: {
    value: number
    digits?: number
    color?: string
    digitWidth?: number
    digitHeight?: number
}) {
    const str = String(value).padStart(digits, " ")
    return (
        <div className="flex items-end gap-0.5">
            {str.split("").map((ch, i) => (
                <SegmentDigit key={i} char={ch === " " ? "" : ch} width={digitWidth} height={digitHeight} color={color} />
            ))}
        </div>
    )
}

const BAR_ZONES = [
    { label: "Crisis", color: "#ef4444", sys: 180 },
    { label: "Stage 2", color: "#f97316", sys: 140 },
    { label: "Stage 1", color: "#eab308", sys: 130 },
    { label: "Elevated", color: "#84cc16", sys: 120 },
    { label: "Normal", color: "#22c55e", sys: 90 },
    { label: "Low", color: "#60a5fa", sys: 0 },
]

function getBPZoneIndex(sys: number) {
    if (sys >= 180) return 0
    if (sys >= 140) return 1
    if (sys >= 130) return 2
    if (sys >= 120) return 3
    if (sys >= 90) return 4
    return 5
}

function BPVerticalBar({ systolic }: { systolic: number }) {
    const activeIdx = getBPZoneIndex(systolic)
    return (
        <div className="flex flex-col gap-0.5 h-full justify-center" style={{ minHeight: 180 }}>
            {BAR_ZONES.map((zone, idx) => (
                <div
                    key={zone.label}
                    className="rounded-sm transition-all duration-500"
                    style={{
                        backgroundColor: idx === activeIdx ? zone.color : zone.color + "22",
                        height: 28,
                        width: 10,
                        boxShadow: idx === activeIdx ? `0 0 8px ${zone.color}` : "none",
                    }}
                />
            ))}
        </div>
    )
}

function ECGLine() {
    return (
        <svg width="32" height="14" viewBox="0 0 32 14">
            <polyline
                points="0,7 4,7 6,2 8,12 10,7 14,7 16,4 18,10 20,7 24,7 26,3 28,11 30,7 32,7"
                fill="none"
                stroke="#22c55e"
                strokeWidth="1.5"
                strokeLinejoin="round"
                strokeLinecap="round"
            />
        </svg>
    )
}

function BatteryIcon({ level = 100 }: { level?: number }) {
    const fill = Math.max(0, Math.min(100, level)) / 100
    return (
        <svg width="22" height="12" viewBox="0 0 22 12">
            <rect x="0" y="1" width="19" height="10" rx="2" fill="none" stroke="#888" strokeWidth="1.2" />
            <rect x="19.5" y="3.5" width="2" height="5" rx="1" fill="#888" />
            <rect x="1.5" y="2.5" width={Math.round(16 * fill)} height="7" rx="1" fill={fill > 0.3 ? "#22c55e" : "#ef4444"} />
        </svg>
    )
}

function BluetoothIcon() {
    return (
        <svg width="12" height="16" viewBox="0 0 12 16">
            <path d="M6,1 L6,15 M6,1 L10,5 L6,9 L10,13 M6,9 L2,5 M6,13 L2,9" fill="none" stroke="#60a5fa" strokeWidth="1.5" strokeLinejoin="round" strokeLinecap="round" />
        </svg>
    )
}

function UserIcon({ active = false, color = "#60a5fa" }: { active?: boolean; color?: string }) {
    return (
        <svg width="18" height="18" viewBox="0 0 18 18">
            <circle cx="9" cy="6" r="4" fill={active ? color : color + "44"} />
            <path d="M2,16 C2,12 16,12 16,16" fill={active ? color : color + "44"} />
        </svg>
    )
}

function HeartIcon({ size = 14, color = "#f472b6" }: { size?: number; color?: string }) {
    return (
        <svg width={size} height={size} viewBox="0 0 24 24">
            <path
                d="M12,21 C12,21 3,14 3,8 C3,5.2 5.2,3 8,3 C9.8,3 11.3,3.9 12,5 C12.7,3.9 14.2,3 16,3 C18.8,3 21,5.2 21,8 C21,14 12,21 12,21 Z"
                fill={color}
            />
        </svg>
    )
}

export default function HomeBPPage() {
    const [systolic, setSystolic] = useState(128)
    const [diastolic, setDiastolic] = useState(82)
    const [pulse, setPulse] = useState(74)
    const [measuring, setMeasuring] = useState(false)
    const [time, setTime] = useState(new Date())
    const [readings, setReadings] = useState(1)
    const [activeUser, setActiveUser] = useState<1 | 2>(1)

    const sysRef = useRef(systolic)
    const diaRef = useRef(diastolic)
    const pulseRef = useRef(pulse)

    useEffect(() => { sysRef.current = systolic }, [systolic])
    useEffect(() => { diaRef.current = diastolic }, [diastolic])
    useEffect(() => { pulseRef.current = pulse }, [pulse])

    useEffect(() => {
        const id = setInterval(() => setTime(new Date()), 1000)
        return () => clearInterval(id)
    }, [])

    useEffect(() => {
        const id = setInterval(() => {
            setMeasuring(true)
            setTimeout(() => {
                const newSys = clamp(Math.round(jitter(sysRef.current, 6)), 76, 184)
                const newDia = clamp(Math.round(jitter(diaRef.current, 4)), 50, 112)
                const newPulse = clamp(Math.round(jitter(pulseRef.current, 4)), 48, 108)
                setSystolic(newSys)
                setDiastolic(newDia)
                setPulse(newPulse)
                setReadings((n) => n + 1)
                setMeasuring(false)
            }, 1800)
        }, 6000)
        return () => clearInterval(id)
    }, [])

    const hh = time.getHours() % 12 || 12
    const mm = time.getMinutes().toString().padStart(2, "0")
    const ampm = time.getHours() < 12 ? "AM" : "PM"
    const dd = time.getDate().toString().padStart(2, "0")
    const mo = (time.getMonth() + 1).toString().padStart(2, "0")

    const zoneIdx = getBPZoneIndex(systolic)
    const zoneColor = BAR_ZONES[zoneIdx].color
    const zoneName = BAR_ZONES[zoneIdx].label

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
                    Home Blood Pressure Monitor
                </h1>
                <p className="mt-2 text-sm text-muted-foreground max-w-xl">
                    Consumer-grade home BP monitor UI. Replicates the visual language of a physical
                    device 7-segment LCD digits, AHA vertical bar indicator, dual-user memory, and
                    Bluetooth connectivity. Simulates live readings.
                </p>
            </div>

            <div className="flex justify-center">
                <div
                    className="relative select-none"
                    style={{
                        background: "linear-gradient(145deg, #1a1a1f 0%, #111115 60%, #0d0d10 100%)",
                        borderRadius: 32,
                        padding: "28px 24px 24px",
                        width: 340,
                        boxShadow:
                            "0 0 0 1px #2a2a30, 0 0 0 2px #111115, 0 24px 80px rgba(0,0,0,0.8), inset 0 1px 0 rgba(255,255,255,0.04)",
                    }}
                >
                    <div
                        style={{
                            background: "#060608",
                            borderRadius: 20,
                            padding: "16px 14px 14px",
                            border: "1px solid #1e1e24",
                            boxShadow: "inset 0 2px 8px rgba(0,0,0,0.6)",
                        }}
                    >
                        <div className="flex items-center justify-between mb-3 px-1">
                            <div className="flex items-center gap-2">
                                <span className="font-mono text-xs" style={{ color: "#666" }}>
                                    {hh}:{mm} {ampm}
                                </span>
                                <span className="font-mono text-xs" style={{ color: "#444" }}>
                                    {dd}/{mo}
                                </span>
                            </div>
                            <div className="flex items-center gap-2">
                                <BluetoothIcon />
                                <BatteryIcon level={87} />
                            </div>
                        </div>

                        <div className="flex items-center justify-between px-1 mb-4">
                            <div className="flex items-center gap-3">
                                <button
                                    onClick={() => setActiveUser(1)}
                                    className="flex items-center gap-1"
                                    title="User 1"
                                >
                                    <UserIcon active={activeUser === 1} color="#60a5fa" />
                                </button>
                                <button
                                    onClick={() => setActiveUser(2)}
                                    className="flex items-center gap-1"
                                    title="User 2"
                                >
                                    <UserIcon active={activeUser === 2} color="#f472b6" />
                                </button>
                            </div>
                            <div className="flex items-center gap-3">
                                <span className="font-mono text-xs" style={{ color: "#555" }}>
                                    MEM {readings}
                                </span>
                                <span
                                    className="font-mono text-xs px-1.5 py-0.5 rounded"
                                    style={{ color: "#888", border: "1px solid #222" }}
                                >
                                    AVG
                                </span>
                            </div>
                        </div>

                        <div className="flex items-stretch gap-3">
                            <div className="flex-1 flex flex-col gap-3">
                                <div className="flex flex-col gap-0.5">
                                    <span className="font-mono text-xs uppercase tracking-widest" style={{ color: "#555" }}>
                                        SYS mmHg
                                    </span>
                                    <div
                                        className="rounded-lg flex items-center justify-center py-1"
                                        style={{ backgroundColor: "#0a0a0c" }}
                                    >
                                        {measuring ? (
                                            <div className="flex items-center gap-0.5 opacity-30">
                                                <SegmentDigit char="8" width={26} height={44} />
                                                <SegmentDigit char="8" width={26} height={44} />
                                                <SegmentDigit char="8" width={26} height={44} />
                                            </div>
                                        ) : (
                                            <SegmentNumber value={systolic} digits={3} color="#ffffff" digitWidth={26} digitHeight={44} />
                                        )}
                                    </div>
                                </div>

                                <div className="flex flex-col gap-0.5">
                                    <span className="font-mono text-xs uppercase tracking-widest" style={{ color: "#555" }}>
                                        DIA mmHg
                                    </span>
                                    <div
                                        className="rounded-lg flex items-center justify-center py-1"
                                        style={{ backgroundColor: "#0a0a0c" }}
                                    >
                                        {measuring ? (
                                            <div className="flex items-center gap-0.5 opacity-30">
                                                <SegmentDigit char="8" width={26} height={44} />
                                                <SegmentDigit char="8" width={26} height={44} />
                                                <SegmentDigit char="8" width={26} height={44} />
                                            </div>
                                        ) : (
                                            <SegmentNumber value={diastolic} digits={3} color="#ffffff" digitWidth={26} digitHeight={44} />
                                        )}
                                    </div>
                                </div>

                                <div className="flex flex-col gap-0.5">
                                    <span className="font-mono text-xs uppercase tracking-widest flex items-center gap-1.5" style={{ color: "#555" }}>
                                        <HeartIcon size={10} color="#f472b6" />
                                        PUL /min
                                        <ECGLine />
                                    </span>
                                    <div
                                        className="rounded-lg flex items-center justify-center py-1"
                                        style={{ backgroundColor: "#0a0a0c" }}
                                    >
                                        {measuring ? (
                                            <div className="flex items-center gap-0.5 opacity-30">
                                                <SegmentDigit char="8" width={26} height={44} />
                                                <SegmentDigit char="8" width={26} height={44} />
                                                <SegmentDigit char="8" width={26} height={44} />
                                            </div>
                                        ) : (
                                            <SegmentNumber value={pulse} digits={3} color="#ffffff" digitWidth={26} digitHeight={44} />
                                        )}
                                    </div>
                                </div>
                            </div>

                            <div className="flex flex-col items-center justify-between py-1 gap-1">
                                <BPVerticalBar systolic={systolic} />
                                <span
                                    className="font-mono text-xs text-center mt-1"
                                    style={{ color: zoneColor, fontSize: 9, transition: "color 0.5s" }}
                                >
                                    {zoneName}
                                </span>
                            </div>
                        </div>

                        <div className="flex items-center justify-center mt-3 h-5">
                            {measuring && (
                                <div className="flex items-center gap-2">
                                    <span
                                        className="inline-block w-1.5 h-1.5 rounded-full animate-pulse"
                                        style={{ backgroundColor: "#22c55e" }}
                                    />
                                    <span className="font-mono text-xs" style={{ color: "#22c55e", letterSpacing: "0.1em" }}>
                                        MEASURING
                                    </span>
                                </div>
                            )}
                        </div>
                    </div>

                    <div className="flex justify-center mt-5">
                        <button
                            onClick={() => {
                                if (!measuring) {
                                    setMeasuring(true)
                                    setTimeout(() => {
                                        const newSys = clamp(Math.round(jitter(sysRef.current, 6)), 76, 184)
                                        const newDia = clamp(Math.round(jitter(diaRef.current, 4)), 50, 112)
                                        const newPulse = clamp(Math.round(jitter(pulseRef.current, 4)), 48, 108)
                                        setSystolic(newSys)
                                        setDiastolic(newDia)
                                        setPulse(newPulse)
                                        setReadings((n) => n + 1)
                                        setMeasuring(false)
                                    }, 1800)
                                }
                            }}
                            disabled={measuring}
                            className="font-mono text-xs uppercase tracking-widest transition-all active:scale-95"
                            style={{
                                backgroundColor: measuring ? "#1a1a1f" : "#1e2a1e",
                                color: measuring ? "#444" : "#22c55e",
                                border: `1px solid ${measuring ? "#222" : "#22c55e44"}`,
                                borderRadius: 10,
                                padding: "8px 28px",
                                cursor: measuring ? "not-allowed" : "pointer",
                                boxShadow: measuring ? "none" : "0 0 12px rgba(34,197,94,0.15)",
                            }}
                        >
                            {measuring ? "Measuring…" : "START"}
                        </button>
                    </div>
                </div>
            </div>

            <div className="mt-8 max-w-xs mx-auto">
                <p className="text-xs font-mono uppercase tracking-widest text-muted-foreground mb-3 text-center">
                    AHA Classification
                </p>
                <div className="flex flex-col gap-1.5">
                    {BAR_ZONES.map((zone, idx) => (
                        <div key={zone.label} className="flex items-center gap-3">
                            <div
                                className="w-3 h-3 rounded-sm shrink-0 transition-all duration-500"
                                style={{
                                    backgroundColor: idx === zoneIdx ? zone.color : zone.color + "33",
                                    boxShadow: idx === zoneIdx ? `0 0 6px ${zone.color}` : "none",
                                }}
                            />
                            <span className="font-mono text-xs" style={{ color: idx === zoneIdx ? zone.color : "#555" }}>
                                {zone.label}
                            </span>
                            <span className="font-mono text-xs" style={{ color: "#333" }}>
                                {idx === 0 && "≥ 180"}
                                {idx === 1 && "140–179"}
                                {idx === 2 && "130–139"}
                                {idx === 3 && "120–129"}
                                {idx === 4 && "90–119"}
                                {idx === 5 && "< 90"}
                            </span>
                        </div>
                    ))}
                </div>
            </div>
        </div>
    )
}
