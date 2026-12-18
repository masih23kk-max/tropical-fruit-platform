import React, { useState } from "react";

export type KioskCustomerContactValue = {
  phone: string;
  email: string;
  sendSmsReceipt: boolean;
  sendEmailReceipt: boolean;
  requestOrderUpdates: boolean;
  consentToContact: boolean;
};

type Props = {
  initialValue?: Partial<KioskCustomerContactValue>;
  smsEnabled?: boolean;
  emailEnabled?: boolean;
  requirePhone?: boolean;
  onContinue: (value: KioskCustomerContactValue) => Promise<void> | void;
  onBack?: () => void;
  privacyPolicyUrl?: string;
};

export default function KioskCustomerContact({
  initialValue = {},
  smsEnabled = true,
  emailEnabled = true,
  requirePhone = true,
  onContinue,
  onBack,
  privacyPolicyUrl
}: Props) {
  const [value, setValue] = useState<KioskCustomerContactValue>({
    phone: initialValue.phone || "",
    email: initialValue.email || "",
    sendSmsReceipt: initialValue.sendSmsReceipt ?? true,
    sendEmailReceipt: initialValue.sendEmailReceipt ?? false,
    requestOrderUpdates: initialValue.requestOrderUpdates ?? true,
    consentToContact: initialValue.consentToContact ?? false
  });
  const [error, setError] = useState("");
  const [submitting, setSubmitting] = useState(false);

  const update = <K extends keyof KioskCustomerContactValue>(key: K, next: KioskCustomerContactValue[K]) => {
    setValue(current => ({ ...current, [key]: next }));
  };

  const submit = async (event: React.FormEvent) => {
    event.preventDefault();
    setError("");
    const phone = value.phone.trim();
    const email = value.email.trim();
    const normalizedPhone = phone.replace(/[\s()-]/g, "");

    if (requirePhone && !/^\+?[0-9]{7,16}$/.test(normalizedPhone)) {
      setError("شماره تلفن همراه معتبر وارد کنید.");
      return;
    }
    if (email && !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) {
      setError("نشانی ایمیل معتبر نیست.");
      return;
    }
    if (value.sendSmsReceipt && !smsEnabled) {
      setError("ارسال پیامک رسید در این فروشگاه فعال نیست.");
      return;
    }
    if (value.sendSmsReceipt && !normalizedPhone) {
      setError("برای دریافت رسید پیامکی، شماره تلفن وارد کنید.");
      return;
    }
    if (value.sendEmailReceipt && (!emailEnabled || !email)) {
      setError("برای رسید ایمیلی، ایمیل معتبر وارد کنید.");
      return;
    }
    if (value.requestOrderUpdates && !value.consentToContact) {
      setError("برای دریافت اطلاع‌رسانی وضعیت سفارش، رضایت تماس را تأیید کنید.");
      return;
    }

    setSubmitting(true);
    try {
      await onContinue({ ...value, phone: normalizedPhone, email });
    } catch (reason) {
      setError(reason instanceof Error ? reason.message : "ثبت اطلاعات تماس انجام نشد.");
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <form className="kiosk-customer-contact" onSubmit={submit} noValidate>
      <header className="kiosk-customer-contact__header">
        <span className="kiosk-step-label">مرحله پایانی</span>
        <h2>رسید سفارش را کجا دریافت می‌کنید؟</h2>
        <p>اطلاعات تماس برای رسید و اطلاع‌رسانی سفارش استفاده می‌شود.</p>
      </header>

      <label>شماره تلفن همراه {requirePhone && <span aria-hidden="true">*</span>}
        <input
          type="tel"
          inputMode="tel"
          autoComplete="tel"
          value={value.phone}
          onChange={event => update("phone", event.target.value)}
          placeholder="+31 6 12345678"
          required={requirePhone}
        />
      </label>

      <label>ایمیل (اختیاری)
        <input
          type="email"
          inputMode="email"
          autoComplete="email"
          value={value.email}
          onChange={event => update("email", event.target.value)}
          placeholder="name@example.com"
        />
      </label>

      <fieldset className="kiosk-customer-contact__preferences">
        <legend>روش دریافت رسید</legend>
        {smsEnabled && <label><input type="checkbox" checked={value.sendSmsReceipt} onChange={event => update("sendSmsReceipt", event.target.checked)} /> ارسال رسید از طریق پیامک</label>}
        {emailEnabled && <label><input type="checkbox" checked={value.sendEmailReceipt} onChange={event => update("sendEmailReceipt", event.target.checked)} /> ارسال رسید از طریق ایمیل</label>}
        {!smsEnabled && !emailEnabled && <p>ارسال دیجیتال رسید در این فروشگاه فعال نیست؛ رسید چاپی در دسترس خواهد بود.</p>}
      </fieldset>

      <fieldset className="kiosk-customer-contact__updates">
        <legend>اطلاع‌رسانی سفارش</legend>
        <label><input type="checkbox" checked={value.requestOrderUpdates} onChange={event => update("requestOrderUpdates", event.target.checked)} /> دریافت پیام تغییر وضعیت و آماده‌شدن سفارش</label>
        <label className="kiosk-customer-contact__consent">
          <input type="checkbox" checked={value.consentToContact} onChange={event => update("consentToContact", event.target.checked)} />
          با دریافت پیام‌های ضروری مرتبط با سفارش موافقم.
        </label>
        <small>این رضایت به‌معنای عضویت در پیام‌های تبلیغاتی نیست.</small>
      </fieldset>

      {privacyPolicyUrl && <p className="kiosk-customer-contact__privacy">اطلاعات تماس طبق <a href={privacyPolicyUrl} target="_blank" rel="noreferrer">سیاست حریم خصوصی</a> فروشگاه پردازش می‌شود.</p>}
      {error && <p className="form-error" role="alert">{error}</p>}

      <footer className="kiosk-customer-contact__actions">
        {onBack && <button type="button" className="button-secondary" disabled={submitting} onClick={onBack}>بازگشت</button>}
        <button type="submit" disabled={submitting}>{submitting ? "در حال ثبت..." : "ادامه و تأیید سفارش"}</button>
      </footer>
    </form>
  );
}
