"use client";

import { useState, useEffect } from "react";
import { BatteryLow, BatteryMedium, BatteryFull, Wifi, WifiOff } from "lucide-react";

interface StatusBarProps {
  batteryLevel: number;
  isConnected: boolean;
  deviceId: string;
}

function BatteryIcon({ level }: { level: number }) {
  if (level <= 20) return <BatteryLow size={16} className="text-red-400" />;
  if (level <= 50) return <BatteryMedium size={16} className="text-yellow-400" />;
  return <BatteryFull size={16} className="text-green-400" />;
}

export default function StatusBar({ batteryLevel, isConnected, deviceId }: StatusBarProps) {
  const [time, setTime] = useState(() => new Date());

  useEffect(() => {
    const id = setInterval(() => setTime(new Date()), 1000);
    return () => clearInterval(id);
  }, []);

  const hh = time.getHours().toString().padStart(2, "0");
  const mm = time.getMinutes().toString().padStart(2, "0");
  const ss = time.getSeconds().toString().padStart(2, "0");

  return (
    <footer
      className="w-full px-6 py-2 flex items-center justify-between text-xs"
      style={{ backgroundColor: "#1A1A2E", borderTop: "1px solid #21262d" }}
      aria-label="System status bar"
    >
      <div className="flex items-center gap-4 text-gray-400">
        <span className="font-mono text-gray-300 tabular-nums text-sm font-semibold">
          {hh}:{mm}:{ss}
        </span>
        <span>·</span>
        <span>Device: <span className="text-gray-300 font-medium">{deviceId}</span></span>
      </div>

      <div className="flex items-center gap-5">
        <div
          className="flex items-center gap-1.5"
          aria-label={isConnected ? "Network connected" : "Network disconnected"}
        >
          {isConnected ? (
            <Wifi size={16} className="text-green-400" />
          ) : (
            <WifiOff size={16} className="text-red-400" />
          )}
          <span className={isConnected ? "text-green-400" : "text-red-400"}>
            {isConnected ? "Hospital Net" : "Disconnected"}
          </span>
        </div>

        <div
          className="flex items-center gap-1.5"
          aria-label={`Battery level: ${batteryLevel}%`}
        >
          <BatteryIcon level={batteryLevel} />
          <span
            className={
              batteryLevel <= 20 ? "text-red-400" : batteryLevel <= 50 ? "text-yellow-400" : "text-green-400"
            }
          >
            {batteryLevel}%
          </span>
        </div>
      </div>
    </footer>
  );
}
