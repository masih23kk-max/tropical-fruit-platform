import React, { useState } from "react";

export type StorePaymentSettingsValue = { cashOnPickup: boolean; onlinePayment: boolean; cardOnPickup: boolean; onlineProvider: string; paymentInstructions: string; currency: string };
type Props = { initialValue: StorePaymentSettingsValue; providers?: string[]; onSave: (value: StorePaymentSettingsValue) => Promise<void> | void };

export default function StorePaymentSettings({ initialValue, providers = ["Stripe", "Mollie", "Adyen", "Custom"], onSave }: Props) {
  const [value, setValue] = useState(initialValue);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState("");
  const update = <K extends keyof StorePaymentSettingsValue>(key: K, next: StorePaymentSettingsValue[K]) => setValue(prev => ({ ...prev, [key]: next }));
  const submit = async (e: React.FormEvent) => {
    e.preventDefault(); setError("");
    if (!value.cashOnPickup && !value.cardOnPickup && !value.onlinePayment) { setError("حداقل یک روش پرداخت را فعال کنید."); return; }
    if (value.onlinePayment && !value.onlineProvider.trim()) { setError("درگاه پرداخت آنلاین را انتخاب کنید."); return; }
    setSaving(true);
    try { await onSave(value); } catch (err) { setError(err instanceof Error ? err.message : "ذخیره تنظیمات ناموفق بود."); } finally { setSaving(false); }
  };
  return <form className="store-payment-settings" onSubmit={submit}>
    <header><h2>تنظیمات پرداخت فروشگاه</h2><p>روش‌های پرداخت قابل ارائه به مشتری را انتخاب کنید.</p></header>
    <fieldset><legend>روش‌های پرداخت</legend>
      <label><input type="checkbox" checked={value.cashOnPickup} onChange={e => update("cashOnPickup", e.target.checked)} /> پرداخت نقدی هنگام تحویل</label>
      <label><input type="checkbox" checked={value.cardOnPickup} onChange={e => update("cardOnPickup", e.target.checked)} /> پرداخت کارت‌خوان هنگام تحویل</label>
      <label><input type="checkbox" checked={value.onlinePayment} onChange={e => update("onlinePayment", e.target.checked)} /> پرداخت آنلاین</label>
    </fieldset>
    {value.onlinePayment && <label>درگاه پرداخت<select value={value.onlineProvider} onChange={e => update("onlineProvider", e.target.value)}><option value="">انتخاب درگاه</option>{providers.map(p => <option key={p} value={p}>{p}</option>)}</select></label>}
    <label>واحد پول<select value={value.currency} onChange={e => update("currency", e.target.value)}><option value="EUR">EUR</option><option value="IRR">IRR</option><option value="USD">USD</option><option value="GBP">GBP</option></select></label>
    <label>توضیحات پرداخت<textarea value={value.paymentInstructions} onChange={e => update("paymentInstructions", e.target.value)} maxLength={1000} rows={4} placeholder="راهنمای پرداخت برای مشتری..." /></label>
    {error && <p role="alert" className="form-error">{error}</p>}
    <button type="submit" disabled={saving}>{saving ? "در حال ذخیره..." : "ذخیره تنظیمات"}</button>
  </form>;
}
