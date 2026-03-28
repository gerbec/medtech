"use client";

import { useState, useEffect } from "react";

export interface Alert {
  id: string;
  type: "warning" | "critical";
  message: string;
  parameter: string;
}

interface AlertBannerProps {
  alerts: Alert[];
}

export default function AlertBanner({ alerts }: AlertBannerProps) {
  const [snoozedUntil, setSnoozedUntil] = useState<number | null>(null);
  const [now, setNow] = useState(Date.now());

  useEffect(() => {
    const id = setInterval(() => setNow(Date.now()), 1000);
    return () => clearInterval(id);
  }, []);

  const isSnoozed = snoozedUntil !== null && now < snoozedUntil;
  const activeAlerts = isSnoozed ? [] : alerts;

  if (activeAlerts.length === 0) return null;

  const hasCritical = activeAlerts.some((a) => a.type === "critical");
  const topAlert = activeAlerts.find((a) => a.type === "critical") ?? activeAlerts[0];

  const bgColor = hasCritical ? "#FF1744" : "#FFD600";
  const textColor = hasCritical ? "#ffffff" : "#000000";
  const icon = hasCritical ? "🚨" : "⚠️";

  const handleSnooze = () => {
    setSnoozedUntil(Date.now() + 2 * 60 * 1000);
  };

  return (
    <div
      className={`w-full flex items-center justify-between px-6 py-3 animate-slide-down ${hasCritical ? "animate-alert-flash" : ""}`}
      style={{ backgroundColor: bgColor, color: textColor }}
      role="alert"
      aria-live="assertive"
    >
      <div className="flex items-center gap-3">
        <span className="text-2xl" aria-hidden="true">{icon}</span>
        <div>
          <p className="font-bold text-sm uppercase tracking-wide">
            {topAlert.type === "critical" ? "Critical Alert" : "Warning"} {topAlert.parameter}
          </p>
          <p className="text-sm">{topAlert.message}</p>
        </div>
        {activeAlerts.length > 1 && (
          <span
            className="ml-2 text-xs font-bold px-2 py-0.5 rounded-full"
            style={{ backgroundColor: "rgba(0,0,0,0.2)" }}
          >
            +{activeAlerts.length - 1} more
          </span>
        )}
      </div>

      <button
        onClick={handleSnooze}
        className="flex-shrink-0 ml-4 px-4 py-1.5 rounded-lg text-sm font-bold border-2 transition-opacity hover:opacity-80"
        style={{ borderColor: textColor, color: textColor }}
        aria-label="Snooze alert for 2 minutes"
      >
        Snooze 2 min
      </button>
    </div>
  );
}
