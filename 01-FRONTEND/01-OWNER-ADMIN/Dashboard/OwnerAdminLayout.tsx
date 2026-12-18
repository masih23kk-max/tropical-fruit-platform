import React, { useState } from "react";
import OwnerAdminDashboard from "./Overview/OwnerAdminDashboard";
import OwnerAdminSidebar, { OwnerAdminNavItem } from "./Navigation/OwnerAdminSidebar";

const pageLabels: Record<Exclude<OwnerAdminNavItem, "overview">, string> = {
  stores: "مدیریت فروشگاه‌ها",
  subscriptions: "مدیریت اشتراک‌ها",
  orders: "سفارش‌های پلتفرم",
  customers: "مشتریان",
  payments: "تراکنش‌ها و پرداخت",
  reports: "گزارش‌ها و تحلیل",
  settings: "تنظیمات پلتفرم",
};

const pageDescriptions: Record<Exclude<OwnerAdminNavItem, "overview">, string> = {
  stores: "فهرست فروشگاه‌های ثبت‌شده، وضعیت فعالیت، برند اختصاصی و جزئیات هر فروشگاه در این بخش مدیریت می‌شود.",
  subscriptions: "پلن‌های اشتراک، تاریخ شروع و پایان، تمدید و وضعیت دسترسی فروشگاه‌ها.",
  orders: "پیگیری سفارش‌های همه فروشگاه‌ها، وضعیت آماده‌سازی و تحویل.",
  customers: "مدیریت مشتریان پلتفرم و مشاهده اطلاعات حساب و سفارش‌های مرتبط.",
  payments: "رسیدگی به پرداخت‌ها، تراکنش‌ها، بازپرداخت و وضعیت مالی.",
  reports: "گزارش‌های عملکرد، فروش، رشد فروشگاه‌ها و شاخص‌های پلتفرم.",
  settings: "پیکربندی عمومی، تنظیمات برند مادر، دسترسی‌ها و گزینه‌های سامانه.",
};

const styles: Record<string, React.CSSProperties> = {
  shell: { display: "flex", minHeight: "100vh", background: "#11101b", color: "#f4f1ff", direction: "rtl", fontFamily: "Tahoma,Arial,sans-serif" },
  main: { flex: 1, minWidth: 0 },
  header: { display: "flex", alignItems: "center", justifyContent: "space-between", gap: 12, flexWrap: "wrap", padding: "20px 24px", borderBottom: "1px solid #302c45", background: "#171524" },
  heading: { margin: 0, fontSize: 18, fontWeight: 800 },
  subheading: { margin: "6px 0 0", color: "#928cae", fontSize: 11 },
  pill: { border: "1px solid #343047", background: "#1c1a2a", borderRadius: 12, color: "#7de0c0", padding: "9px 12px", fontSize: 11 },
  content: { padding: 24 },
  panel: { border: "1px solid #302c45", background: "linear-gradient(145deg,#221f33,#191726)", borderRadius: 20, padding: 24, maxWidth: 900 },
  panelTitle: { margin: "0 0 12px", fontSize: 16 },
  description: { margin: 0, color: "#aaa5c5", fontSize: 12, lineHeight: 2 },
  note: { marginTop: 18, padding: 14, borderRadius: 12, background: "rgba(169,154,255,.08)", color: "#c5bbff", fontSize: 11, lineHeight: 1.9 },
};

export default function OwnerAdminLayout(): React.ReactElement {
  const [activeItem, setActiveItem] = useState<OwnerAdminNavItem>("overview");

  return (
    <div style={styles.shell}>
      {activeItem !== "overview" && <OwnerAdminSidebar activeItem={activeItem} onNavigate={setActiveItem} />}
      <div style={styles.main}>
        <header style={styles.header}>
          <div>
            <h1 style={styles.heading}>{activeItem === "overview" ? "نمای کلی پلتفرم" : pageLabels[activeItem]}</h1>
            <p style={styles.subheading}>Tropical Modern · پنل مدیریت مالک</p>
          </div>
          <span style={styles.pill}>● پنل نمایشی در حال آماده‌سازی API</span>
        </header>
        {activeItem === "overview" ? (
          <OwnerAdminDashboard onNavigate={setActiveItem} />
        ) : (
          <main style={styles.content}>
            <section style={styles.panel}>
              <h2 style={styles.panelTitle}>{pageLabels[activeItem]}</h2>
              <p style={styles.description}>{pageDescriptions[activeItem]}</p>
              <div style={styles.note}>
                اسکلت صفحه و ناوبری آماده است. اطلاعات این بخش تا زمان پیاده‌سازی لایه سرویس و اتصال پایگاه داده، به‌صورت عملیاتی نمایش داده نمی‌شود؛ داده ساختگی به‌عنوان اطلاعات واقعی ارائه نشده است.
              </div>
            </section>
          </main>
        )}
      </div>
    </div>
  );
}
