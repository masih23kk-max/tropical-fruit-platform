import React, { useMemo, useState } from "react";

export type SupportRequestPayload = {
  orderId: string;
  category: "missing_item" | "quality" | "late_delivery" | "payment" | "change_order" | "other";
  subject: string;
  message: string;
  preferredContact: "email" | "phone";
  contactValue: string;
  attachmentNames: string[];
};

type OrderOption = { id: string; orderNumber: string; placedAt?: string };
type Props = {
  orders: OrderOption[];
  defaultOrderId?: string;
  customerEmail?: string;
  customerPhone?: string;
  onSubmit: (payload: SupportRequestPayload) => Promise<void> | void;
  maxAttachments?: number;
};

const categories: { value: SupportRequestPayload["category"]; label: string }[] = [
  { value: "missing_item", label: "کسری یا اشتباه در اقلام سفارش" },
  { value: "quality", label: "کیفیت میوه یا تزئینات" },
  { value: "late_delivery", label: "تأخیر در تحویل" },
  { value: "payment", label: "پرداخت یا بازپرداخت" },
  { value: "change_order", label: "تغییر یا لغو سفارش" },
  { value: "other", label: "موضوع دیگر" }
];

export default function OrderSupportRequestForm({
  orders,
  defaultOrderId,
  customerEmail = "",
  customerPhone = "",
  onSubmit,
  maxAttachments = 3
}: Props) {
  const firstOrderId = useMemo(
    () => orders.some(order => order.id === defaultOrderId) ? defaultOrderId! : orders[0]?.id || "",
    [orders, defaultOrderId]
  );
  const [orderId, setOrderId] = useState(firstOrderId);
  const [category, setCategory] = useState<SupportRequestPayload["category"]>("other");
  const [subject, setSubject] = useState("");
  const [message, setMessage] = useState("");
  const [preferredContact, setPreferredContact] = useState<"email" | "phone">(customerEmail ? "email" : "phone");
  const [contactValue, setContactValue] = useState(customerEmail || customerPhone);
  const [attachments, setAttachments] = useState<string[]>([]);
  const [error, setError] = useState("");
  const [submitted, setSubmitted] = useState(false);
  const [sending, setSending] = useState(false);

  const updateContactMethod = (method: "email" | "phone") => {
    setPreferredContact(method);
    setContactValue(method === "email" ? customerEmail : customerPhone);
  };

  const handleFiles = (event: React.ChangeEvent<HTMLInputElement>) => {
    const files = Array.from(event.target.files || []);
    const valid = files.filter(file => file.size <= 5 * 1024 * 1024 && /^(image\/|application\/pdf)/.test(file.type));
    if (files.length !== valid.length) {
      setError("فقط تصویر یا فایل PDF با حجم حداکثر ۵ مگابایت قابل انتخاب است.");
    } else {
      setError("");
    }
    setAttachments(valid.slice(0, maxAttachments).map(file => file.name));
    event.target.value = "";
  };

  const submit = async (event: React.FormEvent) => {
    event.preventDefault();
    setError("");
    setSubmitted(false);
    if (!orderId) return setError("سفارش موردنظر را انتخاب کنید.");
    if (subject.trim().length < 4) return setError("موضوع درخواست باید دست‌کم ۴ نویسه باشد.");
    if (message.trim().length < 15) return setError("لطفاً توضیحات بیشتری بنویسید (حداقل ۱۵ نویسه).");
    if (preferredContact === "email" && !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(contactValue.trim())) {
      return setError("نشانی ایمیل معتبر وارد کنید.");
    }
    if (preferredContact === "phone" && contactValue.replace(/[^\d+]/g, "").length < 7) {
      return setError("شماره تماس معتبر وارد کنید.");
    }

    setSending(true);
    try {
      await onSubmit({
        orderId,
        category,
        subject: subject.trim(),
        message: message.trim(),
        preferredContact,
        contactValue: contactValue.trim(),
        attachmentNames: attachments
      });
      setSubmitted(true);
      setSubject("");
      setMessage("");
      setAttachments([]);
    } catch (reason) {
      setError(reason instanceof Error ? reason.message : "ارسال درخواست ناموفق بود. دوباره تلاش کنید.");
    } finally {
      setSending(false);
    }
  };

  return (
    <form className="order-support-request-form" onSubmit={submit} noValidate>
      <header>
        <h2>ارتباط با پشتیبانی</h2>
        <p>موضوع را انتخاب کنید تا درخواست شما به تیم مربوطه ارجاع شود.</p>
      </header>

      {orders.length === 0 ? (
        <div className="order-support-request-form__empty" role="status">برای ثبت درخواست، هنوز سفارشی در حساب شما وجود ندارد.</div>
      ) : (
        <>
          <label>سفارش مرتبط
            <select value={orderId} onChange={event => setOrderId(event.target.value)} required>
              {orders.map(order => <option key={order.id} value={order.id}>سفارش #{order.orderNumber}{order.placedAt ? " — " + order.placedAt : ""}</option>)}
            </select>
          </label>

          <label>دسته‌بندی درخواست
            <select value={category} onChange={event => setCategory(event.target.value as SupportRequestPayload["category"])}>
              {categories.map(item => <option key={item.value} value={item.value}>{item.label}</option>)}
            </select>
          </label>

          <label>موضوع
            <input value={subject} onChange={event => setSubject(event.target.value)} maxLength={120} placeholder="خلاصه مشکل یا درخواست" required />
          </label>

          <label>توضیحات
            <textarea value={message} onChange={event => setMessage(event.target.value)} minLength={15} maxLength={3000} rows={6} placeholder="شماره اقلام، شرح مشکل و راه‌حل مورد انتظار را بنویسید..." required />
            <small>{message.length}/3000</small>
          </label>

          <fieldset>
            <legend>روش ترجیحی پاسخ‌گویی</legend>
            <label><input type="radio" checked={preferredContact === "email"} onChange={() => updateContactMethod("email")} /> ایمیل</label>
            <label><input type="radio" checked={preferredContact === "phone"} onChange={() => updateContactMethod("phone")} /> تلفن</label>
            <input value={contactValue} onChange={event => setContactValue(event.target.value)} placeholder={preferredContact === "email" ? "name@example.com" : "شماره تماس"} required />
          </fieldset>

          <label>تصویر یا PDF (اختیاری)
            <input type="file" accept="image/*,application/pdf" multiple onChange={handleFiles} />
            <small>حداکثر {maxAttachments} فایل؛ حجم هر فایل حداکثر ۵ مگابایت.</small>
          </label>
          {attachments.length > 0 && <ul>{attachments.map(name => <li key={name}>{name}</li>)}</ul>}

          {error && <p className="form-error" role="alert">{error}</p>}
          {submitted && <p className="form-success" role="status">درخواست شما ثبت شد. پاسخ از مسیر انتخاب‌شده ارسال می‌شود.</p>}
          <button type="submit" disabled={sending}>{sending ? "در حال ارسال..." : "ثبت درخواست پشتیبانی"}</button>
        </>
      )}
    </form>
  );
}
