"use client";

interface PatientHeaderProps {
  name: string;
  age: number;
  bedId: string;
  patientId: string;
  diagnosis: string;
  isConnected: boolean;
}

export default function PatientHeader({
  name,
  age,
  bedId,
  patientId,
  diagnosis,
  isConnected,
}: PatientHeaderProps) {
  return (
    <header
      className="w-full px-6 py-3 flex items-center justify-between"
      style={{ backgroundColor: "#0D1117", borderBottom: "1px solid #21262d" }}
      aria-label="Patient information header"
    >
      <div className="flex items-center gap-6">
        <div>
          <p className="text-xs text-gray-400 uppercase tracking-widest">Patient</p>
          <p className="text-white text-xl font-bold leading-tight">{name}</p>
        </div>
        <div className="h-10 w-px bg-gray-700" />
        <div>
          <p className="text-xs text-gray-400 uppercase tracking-widest">Age</p>
          <p className="text-white text-lg font-semibold">{age} yrs</p>
        </div>
        <div className="h-10 w-px bg-gray-700" />
        <div>
          <p className="text-xs text-gray-400 uppercase tracking-widest">Bed</p>
          <p className="text-white text-lg font-semibold">{bedId}</p>
        </div>
        <div className="h-10 w-px bg-gray-700" />
        <div>
          <p className="text-xs text-gray-400 uppercase tracking-widest">ID</p>
          <p className="text-white text-lg font-semibold">{patientId}</p>
        </div>
      </div>

      <div className="flex items-center gap-6">
        <div className="text-right">
          <p className="text-xs text-gray-400 uppercase tracking-widest">Diagnosis</p>
          <p className="text-cyan-300 text-sm font-medium">{diagnosis}</p>
        </div>
        <div className="flex items-center gap-2" aria-label={isConnected ? "Device connected" : "Device disconnected"}>
          <span
            className={`inline-block w-3 h-3 rounded-full ${isConnected ? "bg-green-400 animate-blink" : "bg-red-500"}`}
          />
          <span className={`text-sm font-medium ${isConnected ? "text-green-400" : "text-red-400"}`}>
            {isConnected ? "Connected" : "Disconnected"}
          </span>
        </div>
      </div>
    </header>
  );
}
