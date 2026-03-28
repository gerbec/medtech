"use client";

import { useRef, useEffect } from "react";

interface ECGWaveformProps {
  heartRate: number;
}

function generateECGCycle(length: number): number[] {
  const points: number[] = [];
  for (let i = 0; i < length; i++) {
    const t = i / length;
    let y = 0;

    // P wave
    if (t >= 0.08 && t < 0.18) {
      const pt = (t - 0.08) / 0.1;
      y = 0.15 * Math.sin(Math.PI * pt);
    }
    // Q dip
    else if (t >= 0.27 && t < 0.30) {
      const pt = (t - 0.27) / 0.03;
      y = -0.15 * Math.sin(Math.PI * pt);
    }
    // R peak (sharp spike)
    else if (t >= 0.30 && t < 0.34) {
      const pt = (t - 0.30) / 0.04;
      y = Math.sin(Math.PI * pt);
    }
    // S dip
    else if (t >= 0.34 && t < 0.37) {
      const pt = (t - 0.34) / 0.03;
      y = -0.3 * Math.sin(Math.PI * pt);
    }
    // ST segment & T wave
    else if (t >= 0.42 && t < 0.60) {
      const pt = (t - 0.42) / 0.18;
      y = 0.3 * Math.sin(Math.PI * pt);
    }

    points.push(y);
  }
  return points;
}

export default function ECGWaveform({ heartRate }: ECGWaveformProps) {
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const offsetRef = useRef(0);
  const rafRef = useRef<number>(0);

  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext("2d");
    if (!ctx) return;

    const cycleLength = Math.floor((60 / heartRate) * 200);
    const ecgCycle = generateECGCycle(cycleLength);

    const draw = () => {
      const { width, height } = canvas;
      ctx.fillStyle = "#000000";
      ctx.fillRect(0, 0, width, height);

      // Grid lines
      ctx.strokeStyle = "#0a2a0a";
      ctx.lineWidth = 0.5;
      for (let x = 0; x < width; x += 20) {
        ctx.beginPath(); ctx.moveTo(x, 0); ctx.lineTo(x, height); ctx.stroke();
      }
      for (let y = 0; y < height; y += 20) {
        ctx.beginPath(); ctx.moveTo(0, y); ctx.lineTo(width, y); ctx.stroke();
      }

      // Scan line glow
      const scanX = width - 4;
      const gradient = ctx.createLinearGradient(scanX - 40, 0, scanX, 0);
      gradient.addColorStop(0, "transparent");
      gradient.addColorStop(1, "#00FF4120");
      ctx.fillStyle = gradient;
      ctx.fillRect(scanX - 40, 0, 40, height);

      // ECG line
      ctx.beginPath();
      ctx.strokeStyle = "#00FF41";
      ctx.lineWidth = 2;
      ctx.shadowColor = "#00FF41";
      ctx.shadowBlur = 6;

      for (let x = 0; x < width; x++) {
        const idx = ((offsetRef.current + x) % cycleLength + cycleLength) % cycleLength;
        const y = height / 2 - ecgCycle[idx] * (height * 0.38);
        if (x === 0) ctx.moveTo(x, y);
        else ctx.lineTo(x, y);
      }
      ctx.stroke();
      ctx.shadowBlur = 0;

      offsetRef.current = (offsetRef.current + Math.max(1, Math.round(heartRate / 40))) % cycleLength;
      rafRef.current = requestAnimationFrame(draw);
    };

    rafRef.current = requestAnimationFrame(draw);
    return () => cancelAnimationFrame(rafRef.current);
  }, [heartRate]);

  return (
    <div
      className="w-full relative"
      style={{ backgroundColor: "#000000" }}
      aria-label="ECG waveform"
    >
      <div className="absolute top-2 left-3 flex items-center gap-2 z-10">
        <span className="text-xs font-bold tracking-widest" style={{ color: "#00FF41" }}>ECG</span>
        <span className="text-xs text-gray-500">Lead II</span>
      </div>
      <canvas
        ref={canvasRef}
        width={1200}
        height={120}
        className="w-full"
        style={{ display: "block", height: 120 }}
      />
    </div>
  );
}
