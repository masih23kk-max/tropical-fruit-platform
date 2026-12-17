import React from "react";

export default function LoadingSkeleton({ rows = 3, height = 18, radius = 8, label = "در حال بارگذاری اطلاعات" }: { rows?: number; height?: number; radius?: number; label?: string }): React.ReactElement {
  const count = Math.max(1, Math.min(12, Math.floor(rows)));
  return <div dir="rtl" role="status" aria-label={label} style={{ display: "grid", gap: 12, padding: 16, background: "#1c1a2a", border: "1px solid #302c45", borderRadius: 16 }}>
    <span style={{ position: "absolute", width: 1, height: 1, overflow: "hidden", clip: "rect(0,0,0,0)" }}>{label}</span>
    {Array.from({ length: count }, (_, i) => <div key={i} style={{ height, borderRadius: radius, background: "linear-gradient(90deg,#29263b 25%,#39344e 50%,#29263b 75%)", width: i === count - 1 ? "62%" : "100%" }}/>)}
  </div>;
}