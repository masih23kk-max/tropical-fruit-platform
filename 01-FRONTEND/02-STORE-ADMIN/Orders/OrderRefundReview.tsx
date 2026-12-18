import React, { useMemo, useState } from "react";

export type RefundRequestStatus = "pending" | "approved" | "rejected" | "paid";
export type RefundRequest = {
  id: string;
  orderNumber: string;
  customerName: string;
  customerContact?: string;
  amount: number;
  currency: string;
  reason: string;
  customerNote?: string;
  requestedAt: string;
  status: RefundRequestStatus;
  decisionNote?: string;
};

type RefundDecision = {
  requestId: string;
  decision: "approve" | "reject";
  note: string;
};

type Props = {
  requests: RefundRequest[];
  onDecision: (decision: RefundDecision) => Promise<void> | void;
  onOpenOrder?: (request: RefundRequest) => void;
  locale?: string;
};

const statusLabels: Record<RefundRequestStatus, string> = {
  pending: "در انتظار بررسی",
  approved: "تأیید شده",
  rejected: "رد شده",
  paid: "مبلغ بازپرداخت شده"
};

function money(value: number, currency: string, locale: string) {
  return new Intl.NumberFormat(locale, { style: "currency", currency, maximumFractionDigits: 2 }).format(value);
}

function dateLabel(value: string, locale: string) {
  const date = new Date(value);
  return Number.isNaN(date.getTime()) ? value : new Intl.DateTimeFormat(locale, { dateStyle: "medium", timeStyle: "short" }).format(date);
}

export default function OrderRefundReview({ requests, onDecision, onOpenOrder, locale = "fa-IR" }: Props) {
  const [filter, setFilter] = useState<"all" | RefundRequestStatus>("pending");
  const [selectedId, setSelectedId] = useState<string | null>(null);
  const [decisionNote, setDecisionNote] = useState("");
  const [error, setError] = useState("");
  const [pendingId, setPendingId] = useState<string | null>(null);

  const filtered = useMemo(() => requests
    .filter(request => filter === "all" || request.status === filter)
    .sort((a, b) => new Date(b.requestedAt).getTime() - new Date(a.requestedAt).getTime()), [requests, filter]);
  const selected = filtered.find(request => request.id === selectedId) || filtered[0] || null;

  const decide = async (decision: "approve" | "reject") => {
    if (!selected || pendingId) return;
    if (decision === "reject" && !decisionNote.trim()) {
      setError("برای رد درخواست، دلیل تصمیم را وارد کنید.");
      return;
    }
    setError("");
    setPendingId(selected.id);
    try {
      await onDecision({ requestId: selected.id, decision, note: decisionNote.trim() });
      setDecisionNote("");
      setSelectedId(null);
    } catch (reason) {
      setError(reason instanceof Error ? reason.message : "ثبت تصمیم ناموفق بود. دوباره تلاش کنید.");
    } finally {
      setPendingId(null);
    }
  };

  const pendingCount = requests.filter(request => request.status === "pending").length;
  const totalPending = requests.filter(request => request.status === "pending").reduce((sum, item) => sum + item.amount, 0);

  return (
    <section className="order-refund-review" aria-labelledby="refund-review-title">
      <header className="order-refund-review__header">
        <div>
          <h2 id="refund-review-title">بررسی درخواست‌های بازپرداخت</h2>
          <p>درخواست مشتریان را بررسی و نتیجه را ثبت کنید.</p>
        </div>
        <div className="order-refund-review__summary">
          <strong>{pendingCount} درخواست باز</strong>
          <span>مجموع مبالغ در انتظار: {requests[0] ? money(totalPending, requests[0].currency, locale) : "—"}</span>
        </div>
      </header>

      <nav className="order-refund-review__filters" aria-label="فیلتر وضعیت">
        {(["pending", "approved", "rejected", "paid", "all"] as const).map(status => (
          <button key={status} type="button" aria-pressed={filter === status} onClick={() => { setFilter(status); setSelectedId(null); }}>
            {status === "all" ? "همه" : statusLabels[status]}
            {status === "pending" && <span>{pendingCount}</span>}
          </button>
        ))}
      </nav>

      <div className="order-refund-review__layout">
        <div className="order-refund-review__list">
          {filtered.map(request => (
            <button
              type="button"
              key={request.id}
              className={"refund-request-card" + ((selected?.id === request.id) ? " is-selected" : "")}
              onClick={() => { setSelectedId(request.id); setDecisionNote(""); setError(""); }}
            >
              <span><strong>سفارش #{request.orderNumber}</strong><small>{request.customerName}</small></span>
              <span><b>{money(request.amount, request.currency, locale)}</b><small>{statusLabels[request.status]}</small></span>
            </button>
          ))}
          {filtered.length === 0 && <p className="order-refund-review__empty">درخواستی برای این فیلتر وجود ندارد.</p>}
        </div>

        {selected ? (
          <article className="order-refund-review__detail">
            <div className="order-refund-review__detail-top">
              <div><small>درخواست بازپرداخت</small><h3>سفارش #{selected.orderNumber}</h3></div>
              <span data-status={selected.status}>{statusLabels[selected.status]}</span>
            </div>
            <dl>
              <div><dt>مشتری</dt><dd>{selected.customerName}</dd></div>
              {selected.customerContact && <div><dt>راه ارتباطی</dt><dd>{selected.customerContact}</dd></div>}
              <div><dt>مبلغ درخواستی</dt><dd>{money(selected.amount, selected.currency, locale)}</dd></div>
              <div><dt>زمان ثبت</dt><dd>{dateLabel(selected.requestedAt, locale)}</dd></div>
              <div><dt>دلیل درخواست</dt><dd>{selected.reason}</dd></div>
            </dl>
            {selected.customerNote && <blockquote>{selected.customerNote}</blockquote>}
            {selected.decisionNote && <p className="order-refund-review__decision-note">یادداشت تصمیم: {selected.decisionNote}</p>}
            {onOpenOrder && <button type="button" className="refund-open-order" onClick={() => onOpenOrder(selected)}>مشاهده سفارش اصلی</button>}

            {selected.status === "pending" && (
              <div className="order-refund-review__decision">
                <label>
                  یادداشت بررسی
                  <textarea rows={3} maxLength={1000} value={decisionNote} onChange={event => setDecisionNote(event.target.value)} placeholder="توضیح برای ثبت در سوابق درخواست..." />
                </label>
                {error && <p role="alert">{error}</p>}
                <div>
                  <button type="button" disabled={pendingId === selected.id} onClick={() => void decide("reject")}>
                    {pendingId === selected.id ? "در حال ثبت..." : "رد درخواست"}
                  </button>
                  <button type="button" disabled={pendingId === selected.id} onClick={() => void decide("approve")}>
                    {pendingId === selected.id ? "در حال ثبت..." : "تأیید بازپرداخت"}
                  </button>
                </div>
                <small>تأیید این درخواست فقط تصمیم مدیریتی را ثبت می‌کند؛ انتقال واقعی وجه باید از طریق سرویس پرداخت انجام شود.</small>
              </div>
            )}
          </article>
        ) : (
          <div className="order-refund-review__placeholder">برای مشاهده جزئیات، یک درخواست را انتخاب کنید.</div>
        )}
      </div>
    </section>
  );
}
