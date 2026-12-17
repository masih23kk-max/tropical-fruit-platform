import React, { useMemo, useState } from "react";

export type StoreRecord = { id: string; name: string; owner: string; city: string; plan: "پایه" | "حرفه‌ای" | "سازمانی"; status: "فعال" | "تعلیق" | "در انتظار تأیید"; expiresAt: string; orders: number };

const seed: StoreRecord[] = [
  { id: "TM-001", name: "میوه‌آرایی بهار", owner: "نگار محمدی", city: "تهران", plan: "حرفه‌ای", status: "فعال", expiresAt: "۱۴۰۵/۱۲/۲۹", orders: 186 },
  { id: "TM-002", name: "تروپیکال‌شاپ", owner: "آرمان رضایی", city: "اصفهان", plan: "سازمانی", status: "فعال", expiresAt: "۱۴۰۶/۰۲/۱۸", orders: 324 },
  { id: "TM-003", name: "باغ میوه", owner: "سارا کریمی", city: "شیراز", plan: "پایه", status: "در انتظار تأیید", expiresAt: "—", orders: 0 },
  { id: "TM-004", name: "میوه‌چین", owner: "علی احمدی", city: "تبریز", plan: "حرفه‌ای", status: "تعلیق", expiresAt: "۱۴۰۵/۱۰/۰۱", orders: 72 },
];

const palette: Record<StoreRecord["status"], { color: string; bg: string }> = {
  "فعال": { color: "#7de0c0", bg: "rgba(125,224,192,.12)" },
  "تعلیق": { color: "#ffb17d", bg: "rgba(255,177,125,.12)" },
  "در انتظار تأیید": { color: "#82c9ff", bg: "rgba(130,201,255,.12)" },
};

export default function StoreDirectory({ stores = seed, onStatusChange }: { stores?: StoreRecord[]; onStatusChange?: (id: string, status: StoreRecord["status"]) => void }): React.ReactElement {
  const [query, setQuery] = useState("");
  const [status, setStatus] = useState("همه");
  const filtered = useMemo(() => stores.filter(s => (status === "همه" || s.status === status) && [s.name, s.owner, s.id, s.city].some(v => v.toLocaleLowerCase("fa").includes(query.trim().toLocaleLowerCase("fa")))), [stores, query, status]);
  const inputStyle: React.CSSProperties = { background: "#1c1a2a", color: "#f4f1ff", border: "1px solid #343047", borderRadius: 10, padding: "10px 12px", font: "12px Tahoma,Arial" };
  return <section dir="rtl" style={{ background: "#11101b", color: "#f4f1ff", fontFamily: "Tahoma,Arial,sans-serif", padding: 22, borderRadius: 18 }}>
    <header style={{ display: "flex", flexWrap: "wrap", justifyContent: "space-between", gap: 12, marginBottom: 18 }}><div><h2 style={{ margin: 0, fontSize: 18 }}>فهرست فروشگاه‌ها</h2><p style={{ color: "#928cae", fontSize: 11 }}>مدیریت وضعیت و اشتراک فروشگاه‌های پلتفرم</p></div><div style={{ color: "#7de0c0", fontSize: 12 }}>تعداد: {filtered.length}</div></header>
    <div style={{ display: "flex", gap: 10, flexWrap: "wrap", marginBottom: 14 }}><input aria-label="جستجوی فروشگاه" placeholder="جستجو بر اساس نام، مالک، شناسه یا شهر" value={query} onChange={e => setQuery(e.target.value)} style={{ ...inputStyle, minWidth: 220, flex: 1 }}/><select aria-label="فیلتر وضعیت" value={status} onChange={e => setStatus(e.target.value)} style={inputStyle}>{["همه", "فعال", "تعلیق", "در انتظار تأیید"].map(v => <option key={v}>{v}</option>)}</select></div>
    <div style={{ overflowX: "auto" }}><table style={{ width: "100%", minWidth: 760, borderCollapse: "collapse", fontSize: 12 }}><thead><tr>{["شناسه", "فروشگاه", "مالک", "شهر", "پلن", "وضعیت", "پایان اشتراک", "سفارش‌ها", "تغییر وضعیت"].map(h => <th key={h} style={{ textAlign: "right", padding: 12, color: "#928cae", borderBottom: "1px solid #39344e" }}>{h}</th>)}</tr></thead><tbody>{filtered.map(s => <tr key={s.id}>{[s.id,s.name,s.owner,s.city,s.plan,s.status,s.expiresAt,String(s.orders)].map((v,i) => <td key={i} style={{ padding: 12, borderBottom: "1px solid #302c45", whiteSpace: "nowrap" }}>{i===5?<span style={{ color: palette[s.status].color, background: palette[s.status].bg, padding: "5px 8px", borderRadius: 8 }}>{v}</span>:v}</td>)}<td style={{ padding: 10 }}><select aria-label={`وضعیت ${s.name}`} value={s.status} onChange={e => onStatusChange?.(s.id, e.target.value as StoreRecord["status"])} style={inputStyle}>{["فعال","تعلیق","در انتظار تأیید"].map(v=><option key={v}>{v}</option>)}</select></td></tr>)}</tbody></table></div>
    {!filtered.length && <p style={{ textAlign: "center", color: "#928cae", padding: 24 }}>فروشگاهی با این مشخصات پیدا نشد.</p>}
    <p style={{ fontSize: 10, color: "#928cae", marginTop: 14 }}>داده‌های این نسخه نمونه هستند. برای ذخیره دائمی تغییر وضعیت، اتصال به API لازم است.</p>
  </section>;
}