import React from "react";

export default function EmptyState({ title = "موردی برای نمایش وجود ندارد", description = "با تغییر فیلترها یا ایجاد مورد جدید دوباره تلاش کنید.", actionLabel, onAction, icon = "◇" }: { title?: string; description?: string; actionLabel?: string; onAction?: () => void; icon?: React.ReactNode }): React.ReactElement {
  return <div dir="rtl" role="status" style={{ padding: "42px 20px", textAlign: "center", border: "1px dashed #39344e", borderRadius: 18, background: "rgba(169,154,255,.035)", color: "#f4f1ff", fontFamily: "Tahoma,Arial,sans-serif" }}>
    <div aria-hidden="true" style={{ margin: "0 auto 14px", width: 52, height: 52, display: "grid", placeItems: "center", borderRadius: 16, background: "rgba(169,154,255,.12)", color: "#a99aff", fontSize: 24 }}>{icon}</div>
    <h3 style={{ margin: "0 0 8px", fontSize: 14 }}>{title}</h3><p style={{ margin: "0 auto", maxWidth: 420, color: "#928cae", fontSize: 11, lineHeight: 1.9 }}>{description}</p>
    {actionLabel && onAction && <button type="button" onClick={onAction} style={{ marginTop: 18, border: 0, borderRadius: 10, padding: "10px 15px", background: "linear-gradient(135deg,#a99aff,#8b7cf6)", color: "#171426", fontWeight: 800, fontFamily: "inherit", cursor: "pointer" }}>{actionLabel}</button>}
  </div>;
}