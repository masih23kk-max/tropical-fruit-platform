import React, { useMemo, useState } from "react";

export type StoreCustomer = {
  id: string;
  name: string;
  email?: string;
  phone?: string;
  totalOrders: number;
  lifetimeValue: number;
  currency: string;
  lastOrderAt?: string;
  tags: string[];
  marketingConsent: boolean;
};

type SegmentFilter = "all" | "new" | "repeat" | "vip" | "inactive" | "marketing";
type Props = {
  customers: StoreCustomer[];
  onApplyTag: (customerIds: string[], tag: string) => Promise<void> | void;
  onRemoveTag?: (customerIds: string[], tag: string) => Promise<void> | void;
  onOpenCustomer?: (customer: StoreCustomer) => void;
  onCreateCampaign?: (customerIds: string[]) => void;
  vipSpendThreshold?: number;
  inactiveDays?: number;
  locale?: string;
};

const segmentLabels: Record<SegmentFilter, string> = {
  all: "همه مشتریان",
  new: "مشتریان جدید",
  repeat: "مشتریان تکراری",
  vip: "مشتریان ویژه",
  inactive: "غیرفعال",
  marketing: "دارای رضایت بازاریابی"
};

function daysSince(value?: string) {
  if (!value) return Number.POSITIVE_INFINITY;
  const time = new Date(value).getTime();
  return Number.isNaN(time) ? Number.POSITIVE_INFINITY : Math.floor((Date.now() - time) / 86400000);
}

function money(value: number, currency: string, locale: string) {
  return new Intl.NumberFormat(locale, { style: "currency", currency, maximumFractionDigits: 2 }).format(value);
}

export default function CustomerSegments({
  customers,
  onApplyTag,
  onRemoveTag,
  onOpenCustomer,
  onCreateCampaign,
  vipSpendThreshold = 500,
  inactiveDays = 90,
  locale = "fa-IR"
}: Props) {
  const [segment, setSegment] = useState<SegmentFilter>("all");
  const [query, setQuery] = useState("");
  const [selectedIds, setSelectedIds] = useState<string[]>([]);
  const [tag, setTag] = useState("");
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");
  const [success, setSuccess] = useState("");

  const segmented = useMemo(() => customers.filter(customer => {
    switch (segment) {
      case "new": return customer.totalOrders <= 1;
      case "repeat": return customer.totalOrders >= 2;
      case "vip": return customer.lifetimeValue >= vipSpendThreshold;
      case "inactive": return daysSince(customer.lastOrderAt) >= inactiveDays;
      case "marketing": return customer.marketingConsent;
      default: return true;
    }
  }).filter(customer => {
    const needle = query.trim().toLocaleLowerCase();
    return !needle || [customer.name, customer.email || "", customer.phone || "", ...customer.tags]
      .some(value => value.toLocaleLowerCase().includes(needle));
  }), [customers, segment, query, vipSpendThreshold, inactiveDays]);

  const selectedCustomers = segmented.filter(customer => selectedIds.includes(customer.id));
  const allVisibleSelected = segmented.length > 0 && segmented.every(customer => selectedIds.includes(customer.id));

  const toggleVisible = () => {
    setSelectedIds(current => allVisibleSelected
      ? current.filter(id => !segmented.some(customer => customer.id === id))
      : Array.from(new Set([...current, ...segmented.map(customer => customer.id)])));
  };

  const applyTag = async (remove = false) => {
    const normalizedTag = tag.trim();
    if (!normalizedTag || selectedCustomers.length === 0 || busy) return;
    if (remove && !onRemoveTag) return;
    setError("");
    setSuccess("");
    setBusy(true);
    try {
      if (remove) await onRemoveTag!(selectedCustomers.map(customer => customer.id), normalizedTag);
      else await onApplyTag(selectedCustomers.map(customer => customer.id), normalizedTag);
      setSuccess(remove ? "برچسب از مشتریان انتخاب‌شده حذف شد." : "برچسب برای مشتریان انتخاب‌شده ثبت شد.");
      setTag("");
      setSelectedIds([]);
    } catch (reason) {
      setError(reason instanceof Error ? reason.message : "عملیات برچسب‌گذاری انجام نشد.");
    } finally {
      setBusy(false);
    }
  };

  const campaign = () => {
    const eligible = selectedCustomers.filter(customer => customer.marketingConsent);
    if (eligible.length === 0) {
      setError("از میان مشتریان انتخاب‌شده، فردی رضایت دریافت پیام‌های بازاریابی ندارد.");
      return;
    }
    onCreateCampaign?.(eligible.map(customer => customer.id));
  };

  return (
    <section className="customer-segments" aria-labelledby="customer-segments-title">
      <header className="customer-segments__header">
        <div><h2 id="customer-segments-title">بخش‌بندی مشتریان</h2><p>مشتریان را بر اساس رفتار خرید و رضایت ارتباطی مدیریت کنید.</p></div>
        <span>{segmented.length} مشتری</span>
      </header>

      <nav className="customer-segments__tabs" aria-label="بخش مشتریان">
        {(Object.keys(segmentLabels) as SegmentFilter[]).map(key => (
          <button key={key} type="button" aria-pressed={segment === key} onClick={() => { setSegment(key); setSelectedIds([]); }}>
            {segmentLabels[key]}
          </button>
        ))}
      </nav>

      <div className="customer-segments__toolbar">
        <label>جستجوی مشتری<input value={query} onChange={event => setQuery(event.target.value)} placeholder="نام، ایمیل، تلفن یا برچسب..." /></label>
        <div className="customer-segments__bulk">
          <span>{selectedCustomers.length} انتخاب‌شده</span>
          <input value={tag} onChange={event => setTag(event.target.value)} maxLength={40} placeholder="نام برچسب" aria-label="نام برچسب" />
          <button type="button" disabled={busy || !tag.trim() || selectedCustomers.length === 0} onClick={() => void applyTag()}>افزودن برچسب</button>
          {onRemoveTag && <button type="button" disabled={busy || !tag.trim() || selectedCustomers.length === 0} onClick={() => void applyTag(true)}>حذف برچسب</button>}
          {onCreateCampaign && <button type="button" disabled={selectedCustomers.length === 0} onClick={campaign}>ساخت کمپین برای انتخاب‌شده‌ها</button>}
        </div>
      </div>

      {error && <p role="alert" className="form-error">{error}</p>}
      {success && <p role="status" className="form-success">{success}</p>}

      <div className="customer-segments__table-wrap">
        <table>
          <thead>
            <tr>
              <th><input type="checkbox" checked={allVisibleSelected} onChange={toggleVisible} aria-label="انتخاب همه مشتریان نمایش‌داده‌شده" /></th>
              <th>مشتری</th><th>سفارش‌ها</th><th>ارزش خرید</th><th>آخرین سفارش</th><th>برچسب‌ها</th><th>رضایت بازاریابی</th><th>جزئیات</th>
            </tr>
          </thead>
          <tbody>
            {segmented.map(customer => (
              <tr key={customer.id}>
                <td><input type="checkbox" checked={selectedIds.includes(customer.id)} onChange={event => setSelectedIds(current => event.target.checked ? [...current, customer.id] : current.filter(id => id !== customer.id))} aria-label={"انتخاب " + customer.name} /></td>
                <td><strong>{customer.name}</strong><small>{customer.email || customer.phone || "اطلاعات تماس ثبت نشده"}</small></td>
                <td>{customer.totalOrders}</td>
                <td>{money(customer.lifetimeValue, customer.currency, locale)}</td>
                <td>{customer.lastOrderAt ? new Date(customer.lastOrderAt).toLocaleDateString(locale) : "بدون سفارش"}</td>
                <td><div className="customer-segments__tags">{customer.tags.length ? customer.tags.map(item => <span key={item}>{item}</span>) : "—"}</div></td>
                <td>{customer.marketingConsent ? "مجاز" : "ندارد"}</td>
                <td>{onOpenCustomer && <button type="button" onClick={() => onOpenCustomer(customer)}>مشاهده</button>}</td>
              </tr>
            ))}
          </tbody>
        </table>
        {segmented.length === 0 && <p className="customer-segments__empty">مشتری‌ای با این شرایط پیدا نشد.</p>}
      </div>
      <footer>پیام‌های بازاریابی فقط برای مشتریانی قابل هدف‌گیری هستند که رضایت دریافت آن‌ها را ثبت کرده‌اند. تغییر رضایت باید از منبع اصلی داده همگام شود.</footer>
    </section>
  );
}
