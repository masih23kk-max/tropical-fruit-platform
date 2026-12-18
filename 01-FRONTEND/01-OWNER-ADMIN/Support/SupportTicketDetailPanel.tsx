import React, { useState } from "react";

export type SupportMessage = { id: string; author: string; role: "customer" | "support"; body: string; createdAt: string };
export type SupportTicket = { id: string; subject: string; customerName: string; customerEmail?: string; storeName?: string; status: "open" | "in_progress" | "waiting_customer" | "resolved" | "closed"; priority: "low" | "normal" | "high" | "urgent"; createdAt: string; updatedAt: string; messages: SupportMessage[] };
type Props = { ticket: SupportTicket; onReply: (ticketId: string, message: string) => Promise<void> | void; onStatusChange: (ticketId: string, status: SupportTicket["status"]) => Promise<void> | void; onPriorityChange?: (ticketId: string, priority: SupportTicket["priority"]) => Promise<void> | void };

const statusLabels: Record<SupportTicket["status"], string> = { open: "باز", in_progress: "در حال پیگیری", waiting_customer: "منتظر پاسخ مشتری", resolved: "حل‌شده", closed: "بسته" };
const priorityLabels: Record<SupportTicket["priority"], string> = { low: "کم", normal: "عادی", high: "زیاد", urgent: "فوری" };

export default function SupportTicketDetailPanel({ ticket, onReply, onStatusChange, onPriorityChange }: Props) {
  const [draft, setDraft] = useState("");
  const [replying, setReplying] = useState(false);
  const [updating, setUpdating] = useState(false);
  const [error, setError] = useState("");

  const sendReply = async (event: React.FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    const message = draft.trim();
    if (!message) return setError("متن پاسخ را وارد کنید.");
    setError(""); setReplying(true);
    try { await onReply(ticket.id, message); setDraft(""); }
    catch (reason) { setError(reason instanceof Error ? reason.message : "ارسال پاسخ ناموفق بود."); }
    finally { setReplying(false); }
  };

  const changeStatus = async (status: SupportTicket["status"]) => {
    setError(""); setUpdating(true);
    try { await onStatusChange(ticket.id, status); }
    catch (reason) { setError(reason instanceof Error ? reason.message : "تغییر وضعیت ناموفق بود."); }
    finally { setUpdating(false); }
  };

  const changePriority = async (priority: SupportTicket["priority"]) => {
    if (!onPriorityChange) return;
    setError(""); setUpdating(true);
    try { await onPriorityChange(ticket.id, priority); }
    catch (reason) { setError(reason instanceof Error ? reason.message : "تغییر اولویت ناموفق بود."); }
    finally { setUpdating(false); }
  };

  return <section className="support-ticket-detail" aria-labelledby="support-ticket-title">
    <header className="support-ticket-detail__header">
      <div><p>درخواست پشتیبانی #{ticket.id}</p><h2 id="support-ticket-title">{ticket.subject}</h2><span>{ticket.customerName}{ticket.storeName ? ` · ${ticket.storeName}` : ""}</span>{ticket.customerEmail && <a href={`mailto:${ticket.customerEmail}`}>{ticket.customerEmail}</a>}</div>
      <div className="support-ticket-detail__controls">
        <label>وضعیت<select value={ticket.status} disabled={updating} onChange={event => void changeStatus(event.target.value as SupportTicket["status"])}>{Object.entries(statusLabels).map(([key, label]) => <option key={key} value={key}>{label}</option>)}</select></label>
        <label>اولویت<select value={ticket.priority} disabled={updating || !onPriorityChange} onChange={event => void changePriority(event.target.value as SupportTicket["priority"])}>{Object.entries(priorityLabels).map(([key, label]) => <option key={key} value={key}>{label}</option>)}</select></label>
      </div>
    </header>
    <div className="support-ticket-detail__meta"><span>ایجاد: {new Date(ticket.createdAt).toLocaleString()}</span><span>آخرین بروزرسانی: {new Date(ticket.updatedAt).toLocaleString()}</span></div>
    <div className="support-ticket-detail__messages" aria-label="گفت‌وگوی تیکت">
      {ticket.messages.map(message => <article key={message.id} className={`support-message support-message--${message.role}`}>
        <header><strong>{message.author}</strong><time dateTime={message.createdAt}>{new Date(message.createdAt).toLocaleString()}</time></header>
        <p>{message.body}</p>
      </article>)}
      {ticket.messages.length === 0 && <p>هنوز پیامی در این درخواست ثبت نشده است.</p>}
    </div>
    <form className="support-ticket-detail__reply" onSubmit={sendReply}>
      <label htmlFor="support-ticket-reply">ارسال پاسخ</label>
      <textarea id="support-ticket-reply" value={draft} onChange={event => setDraft(event.target.value)} rows={5} maxLength={5000} placeholder="پاسخ خود را بنویسید…" required />
      <div><small>{draft.length}/5000</small><button type="submit" disabled={replying || !draft.trim()}>{replying ? "در حال ارسال…" : "ارسال پاسخ"}</button></div>
    </form>
    {error && <p role="alert" className="form-error">{error}</p>}
  </section>;
}
