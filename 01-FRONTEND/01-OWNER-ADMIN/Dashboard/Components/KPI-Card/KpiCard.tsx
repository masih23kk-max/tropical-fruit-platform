import React from "react";

export type KpiCardProps = { title: string; value: string | number; hint?: string; icon?: React.ReactNode; trend?: { value: string; direction: "up" | "down" | "neutral" }; accent?: string };

export default function KpiCard({ title, value, hint, icon, trend, accent = "#a99aff" }: KpiCardProps): React.ReactElement {
  const trendColor = trend?.direction === "up" ? "#7de0c0" : trend?.direction === "down" ? "#ffb17d" : "#928cae";
  return <article dir="rtl" style={{ background: "linear-gradient(145deg,rgba(34,31,51,.96),rgba(25,23,38,.96))", border: "1px solid #302c45", borderRadius: 18, padding: 18, color: "#f4f1ff", fontFamily: "Tahoma,Arial,sans-serif", minWidth: 0 }}>
    <div style={{ display: "flex", alignItems: "center", justifyContent: "space-between", gap: 12 }}><span style={{ fontSize: 12, color: "#aaa5c5" }}>{title}</span><span aria-hidden="true" style={{ width: 36, height: 36, display: "grid", placeItems: "center", borderRadius: 11, background: `${accent}20`, color: accent }}>{icon ?? "◈"}</span></div>
    <div style={{ fontSize: 26, fontWeight: 800, margin: "16px 0 9px", overflowWrap: "anywhere" }}>{value}</div>
    <div style={{ display: "flex", justifyContent: "space-between", gap: 8, flexWrap: "wrap", fontSize: 10 }}><span style={{ color: "#928cae" }}>{hint}</span>{trend && <span style={{ color: trendColor }}>{trend.direction === "up" ? "↑" : trend.direction === "down" ? "↓" : "•"} {trend.value}</span>}</div>
  </article>;
}