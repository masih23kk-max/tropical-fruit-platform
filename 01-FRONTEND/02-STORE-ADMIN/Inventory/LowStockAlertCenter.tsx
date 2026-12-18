import React, { useMemo, useState } from "react";

export type StockAlertItem = {
  id: string;
  productName: string;
  sku: string;
  category: string;
  unit: string;
  currentStock: number;
  reorderPoint: number;
  updatedAt?: string;
};

type Props = {
  items: StockAlertItem[];
  onAcknowledge: (itemId: string) => Promise<void> | void;
  onOpenAdjustment: (item: StockAlertItem) => void;
  onViewProduct?: (item: StockAlertItem) => void;
};

type Severity = "critical" | "low";

function severityOf(item: StockAlertItem): Severity | null {
  if (item.currentStock <= 0) return "critical";
  if (item.currentStock <= item.reorderPoint) return "low";
  return null;
}

export default function LowStockAlertCenter({ items, onAcknowledge, onOpenAdjustment, onViewProduct }: Props) {
  const [search, setSearch] = useState("");
  const [category, setCategory] = useState("all");
  const [severityFilter, setSeverityFilter] = useState<"all" | Severity>("all");
  const [acknowledged, setAcknowledged] = useState<string[]>([]);
  const [pending, setPending] = useState<string[]>([]);
  const [error, setError] = useState("");

  const categories = useMemo(() => Array.from(new Set(items.map(item => item.category).filter(Boolean))).sort(), [items]);
  const alerts = useMemo(() => items
    .filter(item => severityOf(item) !== null)
    .filter(item => category === "all" || item.category === category)
    .filter(item => severityFilter === "all" || severityOf(item) === severityFilter)
    .filter(item => {
      const term = search.trim().toLocaleLowerCase();
      return !term || [item.productName, item.sku, item.category].some(value => value.toLocaleLowerCase().includes(term));
    })
    .sort((a, b) => {
      const aSeverity = severityOf(a) === "critical" ? 0 : 1;
      const bSeverity = severityOf(b) === "critical" ? 0 : 1;
      return aSeverity - bSeverity || a.currentStock - b.currentStock;
    }), [items, category, severityFilter, search]);

  const criticalCount = items.filter(item => severityOf(item) === "critical").length;
  const lowCount = items.filter(item => severityOf(item) === "low").length;

  const acknowledge = async (itemId: string) => {
    if (pending.includes(itemId)) return;
    setError("");
    setPending(current => [...current, itemId]);
    try {
      await onAcknowledge(itemId);
      setAcknowledged(current => current.includes(itemId) ? current : [...current, itemId]);
    } catch (reason) {
      setError(reason instanceof Error ? reason.message : "ثبت مشاهده هشدار ناموفق بود.");
    } finally {
      setPending(current => current.filter(id => id !== itemId));
    }
  };

  return (
    <section className="low-stock-alert-center" aria-labelledby="low-stock-title">
      <header className="low-stock-alert-center__header">
        <div><h2 id="low-stock-title">مرکز هشدار موجودی</h2><p>مواد اولیه‌ای را که به نقطه سفارش رسیده‌اند پیگیری کنید.</p></div>
        <div className="low-stock-alert-center__counts">
          <span data-level="critical"><strong>{criticalCount}</strong> اتمام موجودی</span>
          <span data-level="low"><strong>{lowCount}</strong> موجودی کم</span>
        </div>
      </header>

      <div className="low-stock-alert-center__filters">
        <label>جستجو<input value={search} onChange={event => setSearch(event.target.value)} placeholder="نام محصول یا کد کالا..." /></label>
        <label>دسته‌بندی<select value={category} onChange={event => setCategory(event.target.value)}><option value="all">همه دسته‌ها</option>{categories.map(value => <option key={value} value={value}>{value}</option>)}</select></label>
        <label>شدت هشدار<select value={severityFilter} onChange={event => setSeverityFilter(event.target.value as "all" | Severity)}><option value="all">همه هشدارها</option><option value="critical">اتمام موجودی</option><option value="low">موجودی کم</option></select></label>
      </div>

      {error && <p className="low-stock-alert-center__error" role="alert">{error}</p>}
      <div className="low-stock-alert-center__table-wrap">
        <table>
          <thead><tr><th>محصول</th><th>دسته‌بندی</th><th>موجودی فعلی</th><th>نقطه سفارش</th><th>وضعیت</th><th>اقدامات</th></tr></thead>
          <tbody>
            {alerts.map(item => {
              const severity = severityOf(item);
              return (
                <tr key={item.id} data-severity={severity}>
                  <td><strong>{item.productName}</strong><small>{item.sku}</small></td>
                  <td>{item.category}</td>
                  <td><b>{item.currentStock} {item.unit}</b></td>
                  <td>{item.reorderPoint} {item.unit}</td>
                  <td><span className={"stock-alert-badge stock-alert-badge--" + severity}>{severity === "critical" ? "اتمام موجودی" : "موجودی کم"}</span></td>
                  <td className="low-stock-alert-center__actions">
                    <button type="button" onClick={() => onOpenAdjustment(item)}>ثبت ورود/خروج</button>
                    {onViewProduct && <button type="button" onClick={() => onViewProduct(item)}>محصول</button>}
                    <button type="button" disabled={acknowledged.includes(item.id) || pending.includes(item.id)} onClick={() => void acknowledge(item.id)}>
                      {acknowledged.includes(item.id) ? "مشاهده شد" : pending.includes(item.id) ? "در حال ثبت..." : "علامت‌گذاری مشاهده"}
                    </button>
                  </td>
                </tr>
              );
            })}
          </tbody>
        </table>
        {alerts.length === 0 && <p className="low-stock-alert-center__empty">هشداری مطابق فیلترهای انتخاب‌شده وجود ندارد.</p>}
      </div>
      <footer className="low-stock-alert-center__footer">هشدارها بر اساس موجودی ثبت‌شده و نقطه سفارش هر کالا محاسبه می‌شوند؛ ثبت خرید یا اصلاح موجودی باید در دفتر انبار انجام شود.</footer>
    </section>
  );
}
