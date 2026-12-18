import React, { useMemo, useState } from "react";

export type TenantSubscriptionEvent = {
  id: string;
  tenantId: string;
  storeName: string;
  eventType: "created" | "renewed" | "upgraded" | "downgraded" | "paused" | "resumed" | "expired" | "cancelled" | "payment_failed";
  description: string;
  actorName: string;
  actorRole: "system" | "owner_admin" | "store_admin" | "customer";
  occurredAt: string;
  previousPlan?: string;
  nextPlan?: string;
  reference?: string;
};

type Props = {
  events: TenantSubscriptionEvent[];
  onOpenTenant: (tenantId: string) => void;
  onExport?: (events: TenantSubscriptionEvent[]) => Promise<void> | void;
  pageSize?: number;
};

const eventLabels: Record<TenantSubscriptionEvent["eventType"], string> = {
  created: "ایجاد اشتراک",
  renewed: "تمدید",
  upgraded: "ارتقای پلن",
  downgraded: "کاهش پلن",
  paused: "تعلیق",
  resumed: "فعال‌سازی مجدد",
  expired: "پایان اشتراک",
  cancelled: "لغو اشتراک",
  payment_failed: "شکست پرداخت"
};

const roleLabels: Record<TenantSubscriptionEvent["actorRole"], string> = {
  system: "سامانه",
  owner_admin: "مدیر پلتفرم",
  store_admin: "مدیر فروشگاه",
  customer: "مشتری"
};

function formatDate(value: string) {
  const date = new Date(value);
  return Number.isNaN(date.getTime()) ? value : new Intl.DateTimeFormat("fa-IR", { dateStyle: "medium", timeStyle: "short" }).format(date);
}

export default function TenantSubscriptionAudit({ events, onOpenTenant, onExport, pageSize = 12 }: Props) {
  const [query, setQuery] = useState("");
  const [eventType, setEventType] = useState<"all" | TenantSubscriptionEvent["eventType"]>("all");
  const [actorRole, setActorRole] = useState<"all" | TenantSubscriptionEvent["actorRole"]>("all");
  const [page, setPage] = useState(1);
  const [exporting, setExporting] = useState(false);
  const [error, setError] = useState("");

  const filtered = useMemo(() => events
    .filter(event => eventType === "all" || event.eventType === eventType)
    .filter(event => actorRole === "all" || event.actorRole === actorRole)
    .filter(event => {
      const term = query.trim().toLocaleLowerCase();
      return !term || [
        event.storeName, event.tenantId, event.description, event.actorName,
        event.reference || "", event.previousPlan || "", event.nextPlan || ""
      ].some(value => value.toLocaleLowerCase().includes(term));
    })
    .sort((a, b) => new Date(b.occurredAt).getTime() - new Date(a.occurredAt).getTime()), [events, eventType, actorRole, query]);

  const totalPages = Math.max(1, Math.ceil(filtered.length / Math.max(1, pageSize)));
  const visible = filtered.slice((page - 1) * pageSize, page * pageSize);

  const exportRows = async () => {
    if (!onExport || exporting) return;
    setError("");
    setExporting(true);
    try {
      await onExport(filtered);
    } catch (reason) {
      setError(reason instanceof Error ? reason.message : "خروجی گزارش تهیه نشد.");
    } finally {
      setExporting(false);
    }
  };

  const setFilter = (callback: () => void) => {
    callback();
    setPage(1);
  };

  return (
    <section className="tenant-subscription-audit" aria-labelledby="tenant-audit-title">
      <header className="tenant-subscription-audit__header">
        <div><h2 id="tenant-audit-title">سوابق تغییرات اشتراک فروشگاه‌ها</h2><p>ردیابی رویدادهای مهم چرخه عمر اشتراک مستأجران پلتفرم.</p></div>
        <div className="tenant-subscription-audit__metrics"><strong>{events.length}</strong><span>رویداد ثبت‌شده</span><strong>{events.filter(event => event.eventType === "payment_failed").length}</strong><span>پرداخت ناموفق</span></div>
      </header>

      <div className="tenant-subscription-audit__filters">
        <label>جستجو<input value={query} onChange={event => setFilter(() => setQuery(event.target.value))} placeholder="نام فروشگاه، شناسه، عامل یا مرجع..." /></label>
        <label>نوع رویداد<select value={eventType} onChange={event => setFilter(() => setEventType(event.target.value as typeof eventType))}>
          <option value="all">همه رویدادها</option>{Object.entries(eventLabels).map(([key, label]) => <option key={key} value={key}>{label}</option>)}
        </select></label>
        <label>عامل تغییر<select value={actorRole} onChange={event => setFilter(() => setActorRole(event.target.value as typeof actorRole))}>
          <option value="all">همه عامل‌ها</option>{Object.entries(roleLabels).map(([key, label]) => <option key={key} value={key}>{label}</option>)}
        </select></label>
        {onExport && <button type="button" disabled={exporting || filtered.length === 0} onClick={() => void exportRows()}>{exporting ? "در حال آماده‌سازی..." : "خروجی گزارش"}</button>}
      </div>

      {error && <p role="alert" className="form-error">{error}</p>}
      <div className="tenant-subscription-audit__table-wrap">
        <table>
          <thead><tr><th>زمان</th><th>فروشگاه</th><th>رویداد</th><th>تغییر پلن</th><th>عامل</th><th>شرح</th><th>مرجع</th><th>عملیات</th></tr></thead>
          <tbody>
            {visible.map(event => (
              <tr key={event.id} data-event={event.eventType}>
                <td><time dateTime={event.occurredAt}>{formatDate(event.occurredAt)}</time></td>
                <td><strong>{event.storeName}</strong><small>{event.tenantId}</small></td>
                <td><span className={"tenant-audit-event tenant-audit-event--" + event.eventType}>{eventLabels[event.eventType]}</span></td>
                <td>{event.previousPlan || "—"}{event.nextPlan ? " ← " + event.nextPlan : ""}</td>
                <td>{event.actorName}<small>{roleLabels[event.actorRole]}</small></td>
                <td>{event.description}</td>
                <td>{event.reference || "—"}</td>
                <td><button type="button" onClick={() => onOpenTenant(event.tenantId)}>مشاهده فروشگاه</button></td>
              </tr>
            ))}
          </tbody>
        </table>
        {filtered.length === 0 && <p className="tenant-subscription-audit__empty">رویدادی با این مشخصات پیدا نشد.</p>}
      </div>

      <footer className="tenant-subscription-audit__pagination">
        <span>نمایش {filtered.length === 0 ? 0 : (page - 1) * pageSize + 1} تا {Math.min(page * pageSize, filtered.length)} از {filtered.length}</span>
        <div>
          <button type="button" disabled={page <= 1} onClick={() => setPage(current => current - 1)}>قبلی</button>
          <span>صفحه {page} از {totalPages}</span>
          <button type="button" disabled={page >= totalPages} onClick={() => setPage(current => current + 1)}>بعدی</button>
        </div>
      </footer>
    </section>
  );
}
