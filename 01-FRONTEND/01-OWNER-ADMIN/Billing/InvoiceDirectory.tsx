import React, { useMemo, useState } from "react";

export type PlatformInvoice = { id: string; invoiceNumber: string; tenantName: string; planName: string; amount: number; currency: string; status: "paid" | "pending" | "overdue" | "void"; issuedAt: string; dueAt: string; paidAt?: string };
type Props = { invoices: PlatformInvoice[]; onOpen?: (invoice: PlatformInvoice) => void; onMarkPaid?: (invoice: PlatformInvoice) => void };

export default function InvoiceDirectory({ invoices, onOpen, onMarkPaid }: Props) {
  const [search, setSearch] = useState("");
  const [status, setStatus] = useState<"all" | PlatformInvoice["status"]>("all");
  const filtered = useMemo(() => invoices.filter(i => (status === "all" || i.status === status) && [i.invoiceNumber, i.tenantName, i.planName].some(v => v.toLowerCase().includes(search.toLowerCase()))), [invoices, search, status]);
  const statusText: Record<PlatformInvoice["status"], string> = { paid: "پرداخت‌شده", pending: "در انتظار", overdue: "معوق", void: "باطل" };
  const totalDue = filtered.filter(i => i.status === "pending" || i.status === "overdue").reduce((sum, i) => sum + i.amount, 0);
  return <section className="invoice-directory">
    <header><div><h2>فهرست صورتحساب‌ها</h2><p>مدیریت صورتحساب اشتراک فروشگاه‌ها</p></div><strong>مطالبات فیلترشده: {new Intl.NumberFormat(undefined, { style: "currency", currency: filtered[0]?.currency || "EUR" }).format(totalDue)}</strong></header>
    <div className="invoice-directory__filters"><input aria-label="جستجوی صورتحساب" value={search} onChange={e => setSearch(e.target.value)} placeholder="شماره، فروشگاه یا پلن..." /><select aria-label="فیلتر وضعیت" value={status} onChange={e => setStatus(e.target.value as typeof status)}><option value="all">همه وضعیت‌ها</option><option value="paid">پرداخت‌شده</option><option value="pending">در انتظار</option><option value="overdue">معوق</option><option value="void">باطل</option></select></div>
    <table><thead><tr><th>شماره</th><th>فروشگاه</th><th>پلن</th><th>مبلغ</th><th>صدور</th><th>سررسید</th><th>وضعیت</th><th>عملیات</th></tr></thead><tbody>
      {filtered.map(invoice => <tr key={invoice.id}><td>{invoice.invoiceNumber}</td><td>{invoice.tenantName}</td><td>{invoice.planName}</td><td>{new Intl.NumberFormat(undefined, { style: "currency", currency: invoice.currency }).format(invoice.amount)}</td><td>{new Date(invoice.issuedAt).toLocaleDateString()}</td><td>{new Date(invoice.dueAt).toLocaleDateString()}</td><td>{statusText[invoice.status]}</td><td><button type="button" onClick={() => onOpen?.(invoice)}>جزئیات</button>{invoice.status !== "paid" && invoice.status !== "void" && <button type="button" onClick={() => onMarkPaid?.(invoice)}>ثبت پرداخت</button>}</td></tr>)}
      {filtered.length === 0 && <tr><td colSpan={8}>صورتحسابی یافت نشد.</td></tr>}
    </tbody></table>
  </section>;
}
