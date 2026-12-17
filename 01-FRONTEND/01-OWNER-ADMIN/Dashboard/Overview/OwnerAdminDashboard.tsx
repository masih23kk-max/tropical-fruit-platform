import React from "react";

/**
 * Tropical Modern — Owner Admin dashboard overview.
 * This view is intentionally self-contained and uses typed local demo data.
 * Replace the demo data with authenticated API responses when the API layer is ready.
 */
type Metric = {
  label: string;
  value: string;
  change: string;
  positive: boolean;
  icon: string;
};

const metrics: Metric[] = [
  { label: "فروش امروز", value: "۲۴,۸۵۰,۰۰۰", change: "۱۲.۸٪ نسبت به دیروز", positive: true, icon: "↗" },
  { label: "سفارش‌های امروز", value: "۱۸۶", change: "۸.۲٪ نسبت به دیروز", positive: true, icon: "▣" },
  { label: "فروشگاه‌های فعال", value: "۴۸", change: "۳ فروشگاه جدید", positive: true, icon: "⌂" },
  { label: "اشتراک‌های فعال", value: "۴۲", change: "۲ مورد نیازمند تمدید", positive: false, icon: "◇" },
];

const recentOrders = [
  { id: "#TM-1048", store: "میوه‌آرایی بهار", customer: "نگار محمدی", amount: "۱,۸۵۰,۰۰۰", status: "در حال آماده‌سازی", tone: "orange" },
  { id: "#TM-1047", store: "تروپیکال‌شاپ", customer: "آرمان رضایی", amount: "۲,۴۲۰,۰۰۰", status: "تحویل‌شده", tone: "green" },
  { id: "#TM-1046", store: "باغ میوه", customer: "سارا کریمی", amount: "۹۸۰,۰۰۰", status: "در انتظار تأیید", tone: "blue" },
  { id: "#TM-1045", store: "میوه‌آرایی بهار", customer: "علی احمدی", amount: "۳,۱۲۰,۰۰۰", status: "تحویل‌شده", tone: "green" },
];

const chartValues = [36, 52, 43, 68, 57, 78, 64, 88, 72, 94, 82, 100];

const styles: Record<string, React.CSSProperties> = {
  page: { minHeight: "100vh", background: "#11101b", color: "#f4f1ff", fontFamily: "Tahoma, Arial, sans-serif", direction: "rtl", padding: "24px", boxSizing: "border-box" },
  shell: { maxWidth: "1440px", margin: "0 auto" },
  header: { display: "flex", justifyContent: "space-between", alignItems: "center", gap: 16, flexWrap: "wrap", marginBottom: 28 },
  brand: { display: "flex", alignItems: "center", gap: 12 },
  logo: { width: 48, height: 48, borderRadius: 16, display: "grid", placeItems: "center", background: "linear-gradient(135deg,#a99aff,#7de0c0)", color: "#171426", fontSize: 24, fontWeight: 800 },
  title: { margin: 0, fontSize: 23, fontWeight: 800 },
  subtitle: { margin: "6px 0 0", color: "#aaa5c5", fontSize: 12 },
  actions: { display: "flex", gap: 10, alignItems: "center" },
  button: { border: "1px solid #343047", background: "#1c1a2a", color: "#e9e5ff", borderRadius: 12, padding: "11px 15px", fontSize: 12, cursor: "pointer" },
  primary: { border: 0, background: "linear-gradient(135deg,#a99aff,#8b7cf6)", color: "#171426", fontWeight: 800, borderRadius: 12, padding: "12px 16px", fontSize: 12, cursor: "pointer" },
  grid: { display: "grid", gridTemplateColumns: "repeat(auto-fit,minmax(210px,1fr))", gap: 16, marginBottom: 18 },
  card: { background: "linear-gradient(145deg,rgba(34,31,51,.96),rgba(25,23,38,.96))", border: "1px solid #302c45", borderRadius: 20, padding: 20, boxShadow: "0 12px 32px rgba(0,0,0,.12)" },
  metricTop: { display: "flex", justifyContent: "space-between", alignItems: "center", color: "#aaa5c5", fontSize: 12 },
  metricIcon: { width: 36, height: 36, borderRadius: 12, display: "grid", placeItems: "center", background: "rgba(169,154,255,.13)", color: "#a99aff", fontSize: 18 },
  metricValue: { fontSize: 26, fontWeight: 800, margin: "18px 0 10px", letterSpacing: "-.5px" },
  trend: { fontSize: 11 },
  columns: { display: "grid", gridTemplateColumns: "minmax(0,1.6fr) minmax(280px,1fr)", gap: 16, marginBottom: 18 },
  sectionTitle: { display: "flex", justifyContent: "space-between", alignItems: "center", margin: "0 0 18px", fontSize: 15, fontWeight: 800 },
  muted: { color: "#aaa5c5", fontSize: 11 },
  chart: { height: 220, display: "flex", alignItems: "end", gap: 10, padding: "10px 4px 0", borderBottom: "1px solid #39344e" },
  bar: { flex: 1, minWidth: 6, borderRadius: "8px 8px 0 0", background: "linear-gradient(180deg,#a99aff,#6e5de2)", opacity: .9 },
  chartLabels: { display: "flex", justifyContent: "space-between", color: "#77718f", fontSize: 10, marginTop: 10 },
  statusRow: { display: "flex", justifyContent: "space-between", alignItems: "center", padding: "13px 0", borderBottom: "1px solid #302c45", fontSize: 12 },
  statusName: { display: "flex", alignItems: "center", gap: 9 },
  dot: { width: 8, height: 8, borderRadius: "50%", display: "inline-block" },
  tableWrap: { overflowX: "auto" },
  table: { width: "100%", borderCollapse: "collapse", minWidth: 650, fontSize: 12 },
  th: { textAlign: "right", color: "#928cae", fontWeight: 500, padding: "12px 10px", borderBottom: "1px solid #39344e" },
  td: { padding: "14px 10px", borderBottom: "1px solid #302c45", color: "#e4e0f6" },
  pill: { display: "inline-block", borderRadius: 9, padding: "6px 9px", fontSize: 10, whiteSpace: "nowrap" },
};

export default function OwnerAdminDashboard(): React.ReactElement {
  return (
    <main style={styles.page}>
      <div style={styles.shell}>
        <header style={styles.header}>
          <div style={styles.brand}>
            <div style={styles.logo} aria-hidden="true">T</div>
            <div>
              <h1 style={styles.title}>داشبورد مدیریت مرکزی</h1>
              <p style={styles.subtitle}>Tropical Modern · نمای کلی پلتفرم</p>
            </div>
          </div>
          <div style={styles.actions}>
            <button type="button" style={styles.button} aria-label="اعلان‌ها">♧ اعلان‌ها</button>
            <button type="button" style={styles.primary}>＋ افزودن فروشگاه</button>
          </div>
        </header>

        <section style={styles.grid} aria-label="شاخص‌های اصلی">
          {metrics.map((metric) => (
            <article key={metric.label} style={styles.card}>
              <div style={styles.metricTop}>
                <span>{metric.label}</span>
                <span style={styles.metricIcon} aria-hidden="true">{metric.icon}</span>
              </div>
              <div style={styles.metricValue}>{metric.value}</div>
              <span style={{ ...styles.trend, color: metric.positive ? "#7de0c0" : "#ffb17d" }}>{metric.change}</span>
            </article>
          ))}
        </section>

        <section style={styles.columns}>
          <article style={styles.card}>
            <h2 style={styles.sectionTitle}><span>روند فروش پلتفرم</span><span style={styles.muted}>۱۲ ماه اخیر · داده نمونه</span></h2>
            <div style={styles.chart} role="img" aria-label="نمودار میله‌ای روند فروش در ۱۲ ماه اخیر">
              {chartValues.map((value, index) => (
                <div key={index} style={{ ...styles.bar, height: `${value}%` }} title={`ماه ${index + 1}: ${value}`} />
              ))}
            </div>
            <div style={styles.chartLabels}><span>فروردین</span><span>تیر</span><span>مهر</span><span>دی</span><span>اسفند</span></div>
          </article>

          <article style={styles.card}>
            <h2 style={styles.sectionTitle}><span>وضعیت سامانه</span><span style={{ ...styles.pill, background: "rgba(125,224,192,.12)", color: "#7de0c0" }}>● همه‌چیز عادی</span></h2>
            {[
              ["API و سرویس‌ها", "#7de0c0", "فعال"],
              ["پایگاه داده", "#7de0c0", "متصل"],
              ["وب‌اپ مشتری", "#82c9ff", "در دسترس"],
              ["کیوسک‌ها", "#ffb17d", "۱۲ دستگاه آنلاین"],
              ["پرداخت‌ها", "#7de0c0", "فعال"],
            ].map(([label, color, value]) => (
              <div key={label} style={styles.statusRow}>
                <span style={styles.statusName}><span style={{ ...styles.dot, background: color }} />{label}</span>
                <span style={{ color, fontSize: 11 }}>{value}</span>
              </div>
            ))}
          </article>
        </section>

        <section style={styles.card}>
          <h2 style={styles.sectionTitle}><span>آخرین سفارش‌های پلتفرم</span><button type="button" style={styles.button}>مشاهده همه سفارش‌ها ←</button></h2>
          <div style={styles.tableWrap}>
            <table style={styles.table}>
              <thead><tr>
                {["شناسه سفارش", "فروشگاه", "مشتری", "مبلغ (تومان)", "وضعیت"].map((heading) => <th key={heading} style={styles.th}>{heading}</th>)}
              </tr></thead>
              <tbody>
                {recentOrders.map((order) => {
                  const tone = order.tone === "green" ? { background: "rgba(125,224,192,.12)", color: "#7de0c0" } : order.tone === "orange" ? { background: "rgba(255,177,125,.12)", color: "#ffb17d" } : { background: "rgba(130,201,255,.12)", color: "#82c9ff" };
                  return <tr key={order.id}>
                    <td style={styles.td}>{order.id}</td><td style={styles.td}>{order.store}</td><td style={styles.td}>{order.customer}</td><td style={styles.td}>{order.amount}</td>
                    <td style={styles.td}><span style={{ ...styles.pill, ...tone }}>{order.status}</span></td>
                  </tr>;
                })}
              </tbody>
            </table>
          </div>
          <p style={{ ...styles.muted, margin: "14px 0 0" }}>این صفحه در حال حاضر با داده‌های نمایشی رندر می‌شود؛ اتصال به API و اطلاعات واقعی در مرحله پیاده‌سازی سرویس‌ها انجام خواهد شد.</p>
        </section>
      </div>
    </main>
  );
}
