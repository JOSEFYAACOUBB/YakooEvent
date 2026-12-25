import { AlertCircle } from "lucide-react";

export default function PlaceholderPage({ title }: { title: string }) {
  return (
    <div className="flex flex-col items-center justify-center py-24">
      <div className="w-16 h-16 rounded-2xl flex items-center justify-center mb-4" style={{ background: "rgba(245,166,35,0.1)" }}>
        <AlertCircle size={28} style={{ color: "#8F5400" }} />
      </div>
      <h3 className="text-lg font-semibold mb-2" style={{ color: "#1B2A4A" }}>{title}</h3>
      <p className="text-sm text-center max-w-xs" style={{ color: "#56637F" }}>Cette section est en cours de développement.</p>
    </div>
  );
}
