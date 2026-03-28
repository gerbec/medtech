"use client";

interface BloodPressureDisplayProps {
  systolic: number;
  diastolic: number;
}

function getColor(systolic: number): string {
  if (systolic >= 140 || systolic < 90) return "#FF1744";
  if (systolic >= 130) return "#FFD600";
  return "#69F0AE";
}

function getStatus(systolic: number): string {
  if (systolic >= 140) return "Hypertension";
  if (systolic < 90) return "Hypotension";
  if (systolic >= 130) return "Elevated";
  return "Normal";
}

export default function BloodPressureDisplay({ systolic, diastolic }: BloodPressureDisplayProps) {
  const map = Math.round((systolic + 2 * diastolic) / 3);
  const color = getColor(systolic);
  const status = getStatus(systolic);
  const isAlert = systolic >= 140 || systolic < 90;

  return (
    <div
      className="rounded-xl p-5 flex flex-col gap-2 border"
      style={{
        backgroundColor: "#0D1117",
        borderColor: isAlert ? color : "#21262d",
        boxShadow: isAlert ? `0 0 16px ${color}40` : "none",
      }}
      aria-label={`Blood pressure: ${systolic}/${diastolic} mmHg, MAP ${map}. Status: ${status}`}
    >
      <p className="text-xs text-gray-400 uppercase tracking-widest">Blood Pressure</p>

      <div className="flex items-baseline gap-2">
        <span
          className="font-bold tabular-nums leading-none"
          style={{ fontSize: 56, color }}
        >
          {systolic}
        </span>
        <span className="text-3xl font-bold text-gray-500">/</span>
        <span
          className="font-bold tabular-nums"
          style={{ fontSize: 36, color }}
        >
          {diastolic}
        </span>
      </div>

      <p className="text-sm font-medium text-gray-400">
        mmHg &nbsp;·&nbsp;
        <span className="font-bold" style={{ color }}>{status}</span>
      </p>

      <div
        className="mt-1 rounded-lg px-3 py-2 flex items-center justify-between"
        style={{ backgroundColor: "#161b22" }}
      >
        <span className="text-xs text-gray-400 uppercase tracking-wide">MAP</span>
        <span className="text-lg font-bold tabular-nums" style={{ color }}>
          {map} <span className="text-sm font-normal text-gray-400">mmHg</span>
        </span>
      </div>

      <p className="text-xs text-gray-500">Normal SYS: 90 – 129 mmHg</p>
    </div>
  );
}
