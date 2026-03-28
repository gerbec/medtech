"use client";

import { useState, useEffect } from "react";
import Link from "next/link";
import { ArrowLeft } from "lucide-react";
import PatientHeader from "@/components/vitals/PatientHeader";
import HeartRateMonitor from "@/components/vitals/HeartRateMonitor";
import OxygenSaturation from "@/components/vitals/OxygenSaturation";
import BloodPressureDisplay from "@/components/vitals/BloodPressureDisplay";
import ECGWaveform from "@/components/vitals/ECGWaveform";
import AlertBanner, { Alert } from "@/components/vitals/AlertBanner";
import StatusBar from "@/components/vitals/StatusBar";

const PATIENT = {
    name: "Alejandro Gerbec",
    age: 35,
    bedId: "UCI-04",
    patientId: "PAT-2048-B",
    diagnosis: "Acute Myocardial Infarction",
};

function clamp(val: number, min: number, max: number) {
    return Math.min(Math.max(val, min), max);
}

function jitter(val: number, delta: number) {
    return val + (Math.random() - 0.5) * delta * 2;
}

export default function VitalsPage() {
    const [heartRate, setHeartRate] = useState(78);
    const [spo2, setSpo2] = useState(97.2);
    const [systolic, setSystolic] = useState(122);
    const [diastolic, setDiastolic] = useState(78);
    const [isConnected] = useState(true);

    useEffect(() => {
        const id = setInterval(() => {
            setHeartRate((v) => clamp(Math.round(jitter(v, 3)), 40, 160));
            setSpo2((v) => parseFloat(clamp(jitter(v, 0.3), 85, 100).toFixed(1)));
            setSystolic((v) => clamp(Math.round(jitter(v, 2)), 70, 200));
            setDiastolic((v) => clamp(Math.round(jitter(v, 1.5)), 40, 130));
        }, 2000);
        return () => clearInterval(id);
    }, []);

    const alerts: Alert[] = [];
    if (heartRate < 60 || heartRate > 100) {
        alerts.push({
            id: "hr",
            type: heartRate < 50 || heartRate > 120 ? "critical" : "warning",
            parameter: "Heart Rate",
            message: `${heartRate} BPM ${heartRate < 60 ? "Bradycardia" : "Tachycardia"} detected`,
        });
    }
    if (spo2 < 94) {
        alerts.push({
            id: "spo2",
            type: spo2 < 90 ? "critical" : "warning",
            parameter: "SpO₂",
            message: `${spo2.toFixed(1)}% ${spo2 < 90 ? "Critical hypoxia" : "Low oxygen saturation"}`,
        });
    }
    if (systolic >= 140 || systolic < 90) {
        alerts.push({
            id: "bp",
            type: systolic >= 160 || systolic < 80 ? "critical" : "warning",
            parameter: "Blood Pressure",
            message: `${systolic}/${diastolic} mmHg ${systolic >= 140 ? "Hypertension" : "Hypotension"}`,
        });
    }

    const hrAlert = heartRate < 60 || heartRate > 100;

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
                <h1 className="font-montserrat text-3xl font-bold">Vital Signs Monitor</h1>
                <p className="mt-2 text-sm text-muted-foreground max-w-xl">
                    Healthcare ICU monitor UI built with React, Canvas API, and CSS animations.
                    Data simulates live patient fluctuations. Built with accessibility and clinical
                    clarity in mind.
                </p>
            </div>

            <div
                className="w-full flex flex-col font-mono border border-gray-800 rounded-xl overflow-hidden"
                style={{ backgroundColor: "#0D1117" }}
            >
                <AlertBanner alerts={alerts} />
                <PatientHeader
                    name={PATIENT.name}
                    age={PATIENT.age}
                    bedId={PATIENT.bedId}
                    patientId={PATIENT.patientId}
                    diagnosis={PATIENT.diagnosis}
                    isConnected={isConnected}
                />
                <ECGWaveform heartRate={heartRate} />
                <div className="flex-1 grid grid-cols-1 md:grid-cols-3 gap-4 p-4">
                    <HeartRateMonitor value={heartRate} isAlert={hrAlert} />
                    <OxygenSaturation value={spo2} />
                    <BloodPressureDisplay systolic={systolic} diastolic={diastolic} />
                </div>
                <StatusBar
                    batteryLevel={82}
                    isConnected={isConnected}
                    deviceId="MON-7741-A"
                />
            </div>
        </div>
    );
}
