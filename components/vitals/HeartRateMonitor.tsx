"use client";

interface HeartRateMonitorProps {
  value: number;
  isAlert: boolean;
}

export default function HeartRateMonitor({ value, isAlert }: HeartRateMonitorProps) {
  const color = isAlert ? "#FF4444" : "#00FF88";

  return (
    <div
      className="rounded-[14px] flex flex-col gap-2 border"
      style={{
        backgroundColor: "#0D1117",
        borderColor: isAlert ? "#FF4444" : "#21262d",
        boxShadow: isAlert ? "0 0 16px #FF444440" : "none",
        paddingTop: 21,
        paddingLeft: 21,
        paddingRight: 1,
        paddingBottom: 1,
      }}
      aria-label={`Heart rate: ${value} BPM${isAlert ? " Alert" : ""}`}
    >
      <p
        className="text-[12px] uppercase font-normal"
        style={{ color: "#99a1af", letterSpacing: "1.2px" }}
      >
        Heart Rate
      </p>

      <div className="flex flex-col items-center gap-3 py-2">
        <div className="flex items-center gap-4">
          <span
            className={isAlert ? "animate-alert-flash" : "animate-heartbeat"}
            style={{ color, fontSize: 36, lineHeight: "54px" }}
            aria-hidden="true"
          >
            ♥
          </span>
          <span
            className="font-bold tabular-nums"
            style={{ fontSize: 64, lineHeight: "64px", color }}
          >
            {value}
          </span>
        </div>

        <div className="flex items-end">
          <span className="font-medium" style={{ fontSize: 14, lineHeight: "20px", color }}>BPM</span>
        </div>

        <p className="text-[12px]" style={{ color: "#6a7282" }}>Normal: 60 – 100 BPM</p>
      </div>
    </div>
  );
}
