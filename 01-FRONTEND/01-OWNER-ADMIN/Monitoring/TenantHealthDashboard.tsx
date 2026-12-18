import React, { useMemo, useState } from "react";

export type TenantHealth = {
  id: string;
  storeName: string;
  ownerName: string;
  planName: string;
  subscriptionEndsAt: string;
  lastOrderAt?: string;
  ordersLast30Days: number;
  failedPaymentsLast30Days: number;
  status: "active" | "trial" | "suspended" | "expired";
};

type Props = {
  tenants: TenantHealth[];
  onOpenTenant?: (tenant: TenantHealth) => void;
  onReviewBilling?: (tenant: TenantHealth) => void;
};

const statusLabel: Record<TenantHealth["status"], string> = {
  active: "فعال",
  trial: "آزمایشی",
  suspended: "تعلیق‌شده",
  expired: "منقضی"
};

export default function TenantHealthDashboard({ tenants, onOpenTenant, onReviewBilling }: Props) {
  const [search, setSearch] = useState("");
  const [status, setStatus] = useState<"all" | TenantHealth["status"]>("all");
  const now = Date.now();

  const rows = useMemo(() => tenants.filter(tenant => {
    const matchesStatus = status === "all" || tenant.status === status;
    const term = search.trim().toLocaleLowerCase();
    const matchesSearch = !term || [tenant.storeName, tenant.ownerName, tenant.planName].some(value => value.toLocaleLowerCase().includes(term));
    return matchesStatus && matchesSearch;
  }).sort((a, b) => new Date(a.subscriptionEndsAt).getTime() - new Date(b.subscriptionEndsAt).getTime()), [tenants, status, search]);

  const activeCount = tenants.filter(tenant => tenant.status === "active").length;
  const attentionCount = tenants.filter(tenant => tenant.status === "suspended" || tenant.status === "expired" || tenant.failedPaymentsLast30Days > 0).length;
  const endingSoonCount = tenants.filter(tenant => {
    const remaining = new Date(tenant.subscriptionEndsAt).getTime() - now;
    return tenant.status === "active" && remaining >= 0 && remaining <= 7 * 86400000;
  }).length;

  const daysRemaining = (date: string) => Math.ceil((new Date(date).getTime() - now) / 86400000);
  return (
    <section className="tenant-health-dashboard">
      <header><div><h2>پایش سلامت فروشگاه‌ها</h2><p>وضعیت اشتراک و نشانه‌های نیازمند پیگیری</p></div></header>
      <div className="tenant-health-dashboard__metrics">
        <article><span>اشتراک‌های فعال</span><strong>{activeCount}</strong></article>
        <article><span>نیازمند پیگیری</span><strong>{attentionCount}</strong></article>
        <article><span>اتمام اشتراک تا ۷ روز</span><strong>{endingSoonCount}</strong></article>
      </div>
      <div className="tenant-health-dashboard__filters">
        <label>جستجو<input value={search} onChange={event => setSearch(event.target.value)} placeholder="نام فروشگاه، مالک یا پلن…" /></label>
        <label>وضعیت اشتراک<select value={status} onChange={event => setStatus(event.target.value as typeof status)}><option value="all">همه</option>{Object.entries(statusLabel).map(([key, label]) => <option key={key} value={key}>{label}</option>)}</select></label>
      </div>
      <div className="tenant-health-dashboard__table-wrap">
        <table><thead><tr><th>فروشگاه</th><th>مالک</th><th>پلن</th><th>وضعیت</th><th>مانده اشتراک</th><th>سفارش ۳۰ روز</th><th>پرداخت ناموفق</th><th>آخرین سفارش</th><th>عملیات</th></tr></thead>
          <tbody>{rows.map(tenant => {
            const days = daysRemaining(tenant.subscriptionEndsAt);
            return <tr key={tenant.id}>
              <td>{tenant.storeName}</td><td>{tenant.ownerName}</td><td>{tenant.planName}</td><td>{statusLabel[tenant.status]}</td>
              <td>{days < 0 ? `منقضی ${Math.abs(days)} روز` : `${days} روز`}</td>
              <td>{tenant.ordersLast30Days}</td><td>{tenant.failedPaymentsLast30Days}</td>
              <td>{tenant.lastOrderAt ? new Date(tenant.lastOrderAt).toLocaleDateString() : "بدون سفارش"}</td>
              <td>{onOpenTenant && <button type="button" onClick={() => onOpenTenant(tenant)}>مشاهده</button>}{onReviewBilling && <button type="button" onClick={() => onReviewBilling(tenant)}>صورتحساب</button>}</td>
            </tr>;
          })}{rows.length === 0 && <tr><td colSpan={9}>فروشگاهی با این فیلترها پیدا نشد.</td></tr>}</tbody>
        </table>
      </div>
    </section>
  );
}
