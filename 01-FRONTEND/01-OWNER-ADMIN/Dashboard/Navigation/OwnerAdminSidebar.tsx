import React from "react";

export type OwnerAdminNavItem =
  | "overview"
  | "stores"
  | "subscriptions"
  | "orders"
  | "customers"
  | "payments"
  | "reports"
  | "settings";

type Props = {
  activeItem?: OwnerAdminNavItem;
  onNavigate?: (item: OwnerAdminNavItem) => void;
  storeName?: string;
};

const navigation: { id: OwnerAdminNavItem; label: string; icon: string; group: string }[] = [
  { id: "overview", label: "نمای کلی", icon: "◫", group: "داشبورد" },
  { id: "stores", label: "مدیریت فروشگاه‌ها", icon: "⌂", group: "مدیریت کسب‌وکار" },
  { id: "subscriptions", label: "اشتراک‌ها", icon: "◇", group: "مدیریت کسب‌وکار" },
  { id: "orders", label: "سفارش‌های پلتفرم", icon: "▤", group: "مدیریت کسب‌وکار" },
  { id: "customers", label: "مشتریان", icon: "♙", group: "مدیریت کسب‌وکار" },
  { id: "payments", label: "تراکنش‌ها و پرداخت", icon: "＄", group: "مالی" },
  { id: "reports", label: "گزارش‌ها و تحلیل", icon: "▥", group: "مالی" },
  { id: "settings", label: "تنظیمات پلتفرم", icon: "⚙", group: "سامانه" },
];

const palette = {
  background: "#171524",
  border: "#302c45",
  text: "#e9e5ff",
  muted: "#928cae",
  accent: "#a99aff",
  mint: "#7de0c0",
};

export default function OwnerAdminSidebar({
  activeItem = "overview",
  onNavigate,
  storeName = "Tropical Modern",
}: Props): React.ReactElement {
  const groups = Array.from(new Set(navigation.map((item) => item.group)));

  return (
    <aside
      aria-label="ناوبری مدیریت مرکزی"
      style={{
        width: 264,
        minWidth: 264,
        minHeight: "100vh",
        boxSizing: "border-box",
        padding: 18,
        background: "linear-gradient(180deg,#1c1a2a 0%,#151321 100%)",
        borderLeft: `1px solid ${palette.border}`,
        color: palette.text,
        direction: "rtl",
        fontFamily: "Tahoma, Arial, sans-serif",
        display: "flex",
        flexDirection: "column",
      }}
    >
      <div style={{ display: "flex", alignItems: "center", gap: 12, padding: "8px 6px 24px" }}>
        <div
          aria-hidden="true"
          style={{
            width: 44,
            height: 44,
            flexShrink: 0,
            display: "grid",
            placeItems: "center",
            borderRadius: 14,
            background: "linear-gradient(135deg,#a99aff,#7de0c0)",
            color: "#171426",
            fontSize: 23,
            fontWeight: 900,
          }}
        >
          T
        </div>
        <div style={{ minWidth: 0 }}>
          <div style={{ fontSize: 14, fontWeight: 800, whiteSpace: "nowrap" }}>{storeName}</div>
          <div style={{ marginTop: 5, color: palette.muted, fontSize: 10 }}>پنل مدیریت مالک پلتفرم</div>
        </div>
      </div>

      <div style={{ height: 1, background: palette.border, margin: "0 2px 18px" }} />

      <nav style={{ flex: 1 }}>
        {groups.map((group) => (
          <section key={group} style={{ marginBottom: 20 }}>
            <h2
              style={{
                margin: "0 8px 9px",
                color: palette.muted,
                fontSize: 10,
                fontWeight: 700,
                letterSpacing: ".2px",
              }}
            >
              {group}
            </h2>
            <div style={{ display: "grid", gap: 5 }}>
              {navigation.filter((item) => item.group === group).map((item) => {
                const selected = item.id === activeItem;
                return (
                  <button
                    key={item.id}
                    type="button"
                    aria-current={selected ? "page" : undefined}
                    onClick={() => onNavigate?.(item.id)}
                    style={{
                      display: "flex",
                      alignItems: "center",
                      gap: 11,
                      width: "100%",
                      padding: "11px 12px",
                      border: selected ? "1px solid rgba(169,154,255,.28)" : "1px solid transparent",
                      borderRadius: 12,
                      background: selected ? "linear-gradient(90deg,rgba(169,154,255,.18),rgba(169,154,255,.07))" : "transparent",
                      color: selected ? palette.accent : palette.text,
                      textAlign: "right",
                      fontFamily: "inherit",
                      fontSize: 12,
                      fontWeight: selected ? 800 : 500,
                      cursor: "pointer",
                    }}
                  >
                    <span
                      aria-hidden="true"
                      style={{
                        width: 26,
                        height: 26,
                        display: "grid",
                        placeItems: "center",
                        borderRadius: 8,
                        background: selected ? "rgba(169,154,255,.16)" : "rgba(146,140,174,.08)",
                        color: selected ? palette.accent : palette.muted,
                        fontSize: 15,
                      }}
                    >
                      {item.icon}
                    </span>
                    <span>{item.label}</span>
                    {selected && <span aria-hidden="true" style={{ marginRight: "auto", color: palette.mint, fontSize: 14 }}>•</span>}
                  </button>
                );
              })}
            </div>
          </section>
        ))}
      </nav>

      <div
        style={{
          padding: 13,
          border: `1px solid ${palette.border}`,
          borderRadius: 14,
          background: "rgba(169,154,255,.05)",
        }}
      >
        <div style={{ display: "flex", alignItems: "center", gap: 8, fontSize: 11, fontWeight: 800 }}>
          <span style={{ width: 7, height: 7, borderRadius: "50%", background: palette.mint }} />
          وضعیت پلتفرم
        </div>
        <p style={{ margin: "8px 0 0", color: palette.muted, fontSize: 10, lineHeight: 1.8 }}>
          سامانه مدیریت مرکزی Tropical Modern
        </p>
      </div>
    </aside>
  );
}
