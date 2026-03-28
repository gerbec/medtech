"use client";

interface OxygenSaturationProps {
  value: number;
}

function getColor(value: number): string {
  if (value >= 94) return "#4FC3F7";
  if (value >= 90) return "#FF6B35";
  return "#FF1744";
}

function getStatus(value: number): string {
  if (value >= 94) return "Normal";
  if (value >= 90) return "Warning";
  return "Critical";
}

export default function OxygenSaturation({ value }: OxygenSaturationProps) {
  const color = getColor(value);
  const status = getStatus(value);
  const isAlert = value < 94;

  const radius = 52;
  const circumference = 2 * Math.PI * radius;
  const progress = Math.min(Math.max(value, 0), 100) / 100;

  const totalSegments = 32;
  const gap = 3;
  const segment = circumference / totalSegments - gap;

  const filledLength = circumference * progress;
  const progressDash = `${filledLength} ${circumference}`;

  const gapCutterDash = `${gap} ${segment}`;
  const gapCutterOffset = -segment;

  return (
    <div
      className="rounded-[14px] flex flex-col gap-2 border"
      style={{
        backgroundColor: "#0D1117",
        borderColor: isAlert ? color : "#21262d",
        boxShadow: isAlert ? `0 0 16px ${color}40` : "none",
        paddingTop: 21,
        paddingLeft: 21,
        paddingRight: 1,
        paddingBottom: 1,
      }}
      aria-label={`Oxygen saturation: ${value.toFixed(1)}% ${status}`}
    >
      <p
        className="text-[12px] uppercase font-normal"
        style={{ color: "#99a1af", letterSpacing: "1.2px" }}
      >
        SpO₂
      </p>

      <div className="flex flex-col items-center gap-3 py-2">
        <div className="relative flex items-center justify-center">
          <svg width="140" height="140" viewBox="0 0 140 140" aria-hidden="true">
            <circle
              cx="70" cy="70" r={radius}
              fill="none"
              stroke="#21262d"
              strokeWidth="10"
            />
            <circle
              cx="70" cy="70" r={radius}
              fill="none"
              stroke={color}
              strokeWidth="10"
              strokeLinecap="butt"
              strokeDasharray={progressDash}
              transform="rotate(-90 70 70)"
              style={{ transition: "stroke-dasharray 0.5s ease, stroke 0.3s ease" }}
            />
            <circle
              cx="70" cy="70" r={radius}
              fill="none"
              stroke="#0D1117"
              strokeWidth="11"
              strokeLinecap="butt"
              strokeDasharray={gapCutterDash}
              strokeDashoffset={gapCutterOffset}
              transform="rotate(-90 70 70)"
            />
          </svg>

          <div className="absolute flex items-end gap-[2px]">
            <span
              className="font-bold tabular-nums"
              style={{ fontSize: 28, lineHeight: "28px", color }}
            >
              {value.toFixed(1)}
            </span>
            <span
              className="font-medium pb-[2px]"
              style={{ fontSize: 14, color }}
            >
              %
            </span>
          </div>
        </div>

        <div className="flex items-center gap-2">
          <span style={{ fontSize: 20, lineHeight: "28px" }} aria-hidden="true">💧</span>
          <span
            className="font-semibold overflow-hidden"
            style={{ fontSize: 20, lineHeight: "20px", color }}
          >
            {status}
          </span>
        </div>

        <p className="text-[12px]" style={{ color: "#6a7282" }}>Normal: ≥ 94%</p>
      </div>
    </div>
  );
}
