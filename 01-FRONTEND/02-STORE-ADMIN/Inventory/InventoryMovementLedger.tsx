import React, { useMemo, useState } from "react";

export type InventoryMovement = { id: string; productName: string; type: "in" | "out" | "adjustment"; quantity: number; unit: string; note?: string; actor: string; createdAt: string };
type Props = { movements: InventoryMovement[]; onExport?: (filtered: InventoryMovement[]) => void };

export default function InventoryMovementLedger({ movements, onExport }: Props) {
  const [query, setQuery] = useState("");
  const [type, setType] = useState<"all" | InventoryMovement["type"]>("all");
  const filtered = useMemo(() => movements.filter(m => (type === "all" || m.type === type) && (m.productName.toLocaleLowerCase().includes(query.toLocaleLowerCase()) || (m.note ?? "").toLocaleLowerCase().includes(query.toLocaleLowerCase()))), [movements, query, type]);
  const label = (t: InventoryMovement["type"]) => t === "in" ? "ورود" : t === "out" ? "خروج" : "اصلاح موجودی";
  return <section className="inventory-ledger">
    <header><div><h2>دفتر گردش موجودی</h2><p>ثبت و پیگیری تغییرات موجودی کالا</p></div><button type="button" onClick={() => onExport?.(filtered)} disabled={!onExport}>خروجی</button></header>
    <div className="inventory-ledger__filters">
      <label>جستجو<input value={query} onChange={e => setQuery(e.target.value)} placeholder="نام محصول یا توضیح..." /></label>
      <label>نوع گردش<select value={type} onChange={e => setType(e.target.value as typeof type)}><option value="all">همه</option><option value="in">ورود</option><option value="out">خروج</option><option value="adjustment">اصلاح موجودی</option></select></label>
    </div>
    <div className="inventory-ledger__table-wrap"><table><thead><tr><th>زمان</th><th>محصول</th><th>نوع</th><th>مقدار</th><th>ثبت‌کننده</th><th>توضیح</th></tr></thead>
      <tbody>{filtered.map(m => <tr key={m.id}><td>{new Date(m.createdAt).toLocaleString()}</td><td>{m.productName}</td><td>{label(m.type)}</td><td>{m.type === "out" ? "−" : m.type === "in" ? "+" : ""}{m.quantity} {m.unit}</td><td>{m.actor}</td><td>{m.note || "—"}</td></tr>)}
      {filtered.length === 0 && <tr><td colSpan={6}>موردی برای نمایش وجود ندارد.</td></tr>}</tbody></table></div>
    <footer>{filtered.length} مورد از {movements.length} گردش</footer>
  </section>;
}
