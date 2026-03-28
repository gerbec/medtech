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

function SegmentDigit({
    char, width = 30, height = 50,
    color = "#1e1e1e", dimColor = "#c2c2c4",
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
    value, digits = 3, color = "#1e1e1e", dimColor = "#c2c2c4",
    digitWidth = 30, digitHeight = 50,
}: {
    value: number; digits?: number; color?: string; dimColor?: string
    digitWidth?: number; digitHeight?: number
}) {
    const str = String(value).padStart(digits, " ")
    return (
        <div className="flex items-end gap-[3px]">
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

function SegmentTime({
    hours, minutes, color = "#1e1e1e", dimColor = "#c2c2c4", digitWidth = 14, digitHeight = 22,
}: {
    hours: number; minutes: number; color?: string; dimColor?: string
    digitWidth?: number; digitHeight?: number
}) {
    const hh = String(hours).padStart(2, "0")
    const mm = String(minutes).padStart(2, "0")
    return (
        <div className="flex items-end gap-[2px]">
            {hh.split("").map((ch, i) => (
                <SegmentDigit key={`h${i}`} char={ch} width={digitWidth} height={digitHeight} color={color} dimColor={dimColor} />
            ))}
            <div className="flex flex-col justify-center gap-[3px] pb-[3px]" style={{ height: digitHeight }}>
                <div className="w-[3px] h-[3px] rounded-full" style={{ backgroundColor: color }} />
                <div className="w-[3px] h-[3px] rounded-full" style={{ backgroundColor: color }} />
            </div>
            {mm.split("").map((ch, i) => (
                <SegmentDigit key={`m${i}`} char={ch} width={digitWidth} height={digitHeight} color={color} dimColor={dimColor} />
            ))}
        </div>
    )
}

function MealIcon({ color = "#1e1e1e" }: { color?: string }) {
    return (
        <svg width="20" height="16" viewBox="0 0 20 16" fill="none">
            <line x1="3" y1="1" x2="3" y2="15" stroke={color} strokeWidth="1.5" strokeLinecap="round" />
            <line x1="1.5" y1="1" x2="1.5" y2="6" stroke={color} strokeWidth="1.2" strokeLinecap="round" />
            <line x1="4.5" y1="1" x2="4.5" y2="6" stroke={color} strokeWidth="1.2" strokeLinecap="round" />
            <path d="M1.5,6 Q3,8 4.5,6" fill="none" stroke={color} strokeWidth="1.2" />
            <line x1="8" y1="1" x2="8" y2="15" stroke={color} strokeWidth="1.5" strokeLinecap="round" />
            <path d="M8,1 Q11,3 11,6 L8,7" fill={color} />
        </svg>
    )
}

function BatteryIcon({ level = 100 }: { level?: number }) {
    const fill = clamp(level, 0, 100) / 100
    return (
        <svg width="24" height="13" viewBox="0 0 26 13">
            <rect x="0" y="1" width="22" height="11" rx="2" fill="none" stroke="#555" strokeWidth="1.4" />
            <rect x="22.5" y="3.5" width="3" height="6" rx="1" fill="#555" />
            <rect x="1.5" y="2.5" width={Math.round(19 * fill)} height="8" rx="1"
                fill={fill > 0.3 ? "#333" : "#ef4444"} />
        </svg>
    )
}

function BloodDropIcon({ color = "#1e1e1e" }: { color?: string }) {
    return (
        <svg width="16" height="20" viewBox="0 0 16 20" fill="none">
            <path d="M8,2 C8,2 2,9 2,13 C2,16.3 4.7,19 8,19 C11.3,19 14,16.3 14,13 C14,9 8,2 8,2 Z"
                fill={color} />
        </svg>
    )
}

const GLUCOSE_ZONES = [
    { label: "Low", color: "#60a5fa", range: "< 70 mg/dL" },
    { label: "Normal", color: "#22c55e", range: "70–99 mg/dL" },
    { label: "Prediabetes", color: "#eab308", range: "100–125 mg/dL" },
    { label: "High", color: "#ef4444", range: "≥ 126 mg/dL" },
]

function getGlucoseZone(g: number) {
    if (g < 70) return GLUCOSE_ZONES[0]
    if (g < 100) return GLUCOSE_ZONES[1]
    if (g < 126) return GLUCOSE_ZONES[2]
    return GLUCOSE_ZONES[3]
}

export default function GlucometerPage() {
    const [glucose, setGlucose] = useState(92)
    const [dayAvg, setDayAvg] = useState(96)
    const [readings, setReadings] = useState(3)
    const [measuring, setMeasuring] = useState(false)
    const [led, setLed] = useState(true)
    const [now, setNow] = useState(new Date())

    const glucoseRef = useRef(glucose)
    const dayAvgRef = useRef(dayAvg)
    useEffect(() => { glucoseRef.current = glucose }, [glucose])
    useEffect(() => { dayAvgRef.current = dayAvg }, [dayAvg])

    useEffect(() => {
        const id = setInterval(() => setNow(new Date()), 1000)
        return () => clearInterval(id)
    }, [])

    useEffect(() => {
        const id = setInterval(() => setLed((v) => !v), 1800)
        return () => clearInterval(id)
    }, [])

    useEffect(() => {
        const id = setInterval(() => {
            setMeasuring(true)
            setTimeout(() => {
                const newG = clamp(Math.round(jitter(glucoseRef.current, 5)), 60, 260)
                setGlucose(newG)
                setDayAvg(clamp(Math.round(jitter(dayAvgRef.current, 2)), 60, 260))
                setReadings((n) => n + 1)
                setMeasuring(false)
            }, 1600)
        }, 6000)
        return () => clearInterval(id)
    }, [])

    const zone = getGlucoseZone(glucose)
    const color = "#1e1e1e"
    const dim = "#c0c0c2"

    const lastH = now.getHours()
    const lastM = now.getMinutes()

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
                    Glucometer
                </h1>
                <p className="mt-2 text-sm text-muted-foreground max-w-xl">
                    Blood glucose monitor UI replicating the 7-segment LCD display, meal indicator,
                    day/average log, and strip slot of a consumer glucometer. Simulates live readings.
                </p>
            </div>

            <div className="flex justify-center">
                <div className="relative" style={{ width: 240 }}>
                    <div
                        className="absolute left-1/2 -translate-x-1/2"
                        style={{
                            top: -14,
                            width: 44,
                            height: 22,
                            background: "linear-gradient(180deg, #e8e8ea 0%, #dcdcde 100%)",
                            borderRadius: "6px 6px 0 0",
                            boxShadow: "0 0 0 1px #cacacc, inset 0 1px 0 rgba(255,255,255,0.6)",
                            zIndex: 0,
                        }}
                    />

                    <div
                        className="relative select-none"
                        style={{
                            background: "linear-gradient(170deg, #f0f0f2 0%, #e8e8ea 40%, #dcdcde 100%)",
                            borderRadius: 32,
                            padding: "20px 18px 24px",
                            boxShadow: [
                                "0 0 0 1px #d0d0d2",
                                "0 2px 0 2px #c8c8ca",
                                "0 24px 60px rgba(0,0,0,0.18)",
                                "inset 0 1px 0 rgba(255,255,255,0.9)",
                                "inset 0 -2px 4px rgba(0,0,0,0.06)",
                            ].join(", "),
                            zIndex: 1,
                        }}
                    >
                        <div
                            className="absolute right-0 top-1/3 flex flex-col gap-2"
                            style={{ transform: "translateX(8px)" }}
                        >
                            {[28, 22].map((h, i) => (
                                <div
                                    key={i}
                                    style={{
                                        width: 8,
                                        height: h,
                                        background: "linear-gradient(90deg, #d8d8da, #ccccce)",
                                        borderRadius: "0 4px 4px 0",
                                        boxShadow: "1px 0 2px rgba(0,0,0,0.12), inset -1px 0 0 rgba(255,255,255,0.4)",
                                    }}
                                />
                            ))}
                        </div>

                        <div className="flex flex-col items-center mb-3 gap-0.5">
                            <span className="font-mono text-sm tracking-widest" style={{ color: "#999" }}>
                                Glucometer
                            </span>
                            <span style={{ color: "#aaa", fontSize: 10 }}>▲</span>
                        </div>

                        <div
                            style={{
                                background: "linear-gradient(160deg, #d4d4d6 0%, #ccccce 100%)",
                                borderRadius: 16,
                                padding: "12px 12px 14px",
                                boxShadow: "inset 0 2px 8px rgba(0,0,0,0.14), inset 0 -1px 2px rgba(255,255,255,0.2)",
                            }}
                        >
                            <div className="flex items-center justify-between mb-2">
                                <MealIcon color={color} />
                                <BatteryIcon level={85} />
                            </div>

                            <div className="flex justify-center mb-1">
                                {measuring ? (
                                    <div className="opacity-20">
                                        <SegmentNumber value={888} digits={3} digitWidth={46} digitHeight={76} color={color} dimColor={dim} />
                                    </div>
                                ) : (
                                    <SegmentNumber value={glucose} digits={3} digitWidth={46} digitHeight={76} color={color} dimColor={dim} />
                                )}
                            </div>

                            <div className="flex items-center gap-1.5 mb-3">
                                <BloodDropIcon color={color} />
                                <span className="font-mono text-[11px] font-semibold" style={{ color }}>
                                    mg/dL
                                </span>
                            </div>

                            <div style={{ height: 1, background: "rgba(0,0,0,0.1)", marginBottom: 8 }} />

                            <div className="flex items-center gap-3">
                                <div className="flex flex-col gap-[2px]">
                                    <span className="font-mono text-[10px] font-bold" style={{ color }}>day</span>
                                    <span className="font-mono text-[10px] font-bold" style={{ color }}>ave</span>
                                </div>
                                <SegmentTime
                                    hours={readings} minutes={lastM}
                                    color={color} dimColor={dim}
                                    digitWidth={13} digitHeight={21}
                                />
                                <SegmentTime
                                    hours={lastH} minutes={lastM}
                                    color={color} dimColor={dim}
                                    digitWidth={13} digitHeight={21}
                                />
                            </div>
                        </div>

                        <div className="flex justify-center mt-4">
                            <div
                                className="w-2.5 h-2.5 rounded-full transition-opacity duration-500"
                                style={{
                                    backgroundColor: "#22c55e",
                                    opacity: led ? 1 : 0.2,
                                    boxShadow: led ? "0 0 6px #22c55e" : "none",
                                }}
                            />
                        </div>
                    </div>
                </div>
            </div>

            <div className="mt-10 max-w-xs mx-auto">
                <p className="text-xs font-mono uppercase tracking-widest text-muted-foreground mb-3 text-center">
                    ADA Classification
                </p>
                <div className="flex flex-col gap-1.5">
                    {GLUCOSE_ZONES.map((z) => (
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
