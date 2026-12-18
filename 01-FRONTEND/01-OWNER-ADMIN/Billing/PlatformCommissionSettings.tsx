import React, { useMemo, useState } from "react";

export type CommissionMode = "percentage" | "fixed" | "mixed";
export type PlanCommissionOverride = {
  planId: string;
  enabled: boolean;
  percentageRate: number;
  fixedAmount: number;
};

export type PlatformCommissionSettingsValue = {
  mode: CommissionMode;
  percentageRate: number;
  fixedAmount: number;
  minimumFee: number;
  maximumFee: number | null;
  currency: string;
  effectiveFrom: string;
  planOverrides: PlanCommissionOverride[];
};

type PlanOption = { id: string; name: string };
type Props = {
  initialValue: PlatformCommissionSettingsValue;
  plans: PlanOption[];
  currencies?: string[];
  onSave: (value: PlatformCommissionSettingsValue) => Promise<void> | void;
};

const numberValue = (value: string) => value === "" ? 0 : Number(value);

export default function PlatformCommissionSettings({ initialValue, plans, currencies = ["EUR", "USD", "GBP", "IRR"], onSave }: Props) {
  const [value, setValue] = useState<PlatformCommissionSettingsValue>(() => ({
    ...initialValue,
    planOverrides: plans.map(plan => initialValue.planOverrides.find(item => item.planId === plan.id) || {
      planId: plan.id,
      enabled: false,
      percentageRate: initialValue.percentageRate,
      fixedAmount: initialValue.fixedAmount
    })
  }));
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState("");
  const [success, setSuccess] = useState("");

  const update = <K extends keyof PlatformCommissionSettingsValue>(key: K, next: PlatformCommissionSettingsValue[K]) => {
    setValue(current => ({ ...current, [key]: next }));
    setSuccess("");
  };

  const effectiveSummary = useMemo(() => {
    if (value.mode === "percentage") return "کارمزد بر اساس درصد مبلغ سفارش محاسبه می‌شود.";
    if (value.mode === "fixed") return "برای هر سفارش مبلغ ثابت دریافت می‌شود.";
    return "مبلغ ثابت به‌علاوه درصدی از مبلغ سفارش دریافت می‌شود.";
  }, [value.mode]);

  const updateOverride = (planId: string, changes: Partial<PlanCommissionOverride>) => {
    update("planOverrides", value.planOverrides.map(item => item.planId === planId ? { ...item, ...changes } : item));
  };

  const submit = async (event: React.FormEvent) => {
    event.preventDefault();
    setError("");
    setSuccess("");
    if (value.mode !== "fixed" && (value.percentageRate < 0 || value.percentageRate > 100)) {
      setError("درصد کارمزد باید بین صفر تا صد باشد.");
      return;
    }
    if (value.mode !== "percentage" && value.fixedAmount < 0) {
      setError("مبلغ ثابت کارمزد نمی‌تواند منفی باشد.");
      return;
    }
    if (value.minimumFee < 0 || (value.maximumFee !== null && value.maximumFee < value.minimumFee)) {
      setError("حداقل و حداکثر کارمزد را بررسی کنید.");
      return;
    }
    if (!value.effectiveFrom) {
      setError("تاریخ شروع اجرای تنظیمات را وارد کنید.");
      return;
    }
    for (const override of value.planOverrides.filter(item => item.enabled)) {
      if (override.percentageRate < 0 || override.percentageRate > 100 || override.fixedAmount < 0) {
        setError("مقادیر کارمزد اختصاصی پلن‌ها معتبر نیست.");
        return;
      }
    }

    setSaving(true);
    try {
      await onSave(value);
      setSuccess("تنظیمات کارمزد با موفقیت برای ثبت ارسال شد.");
    } catch (reason) {
      setError(reason instanceof Error ? reason.message : "ذخیره تنظیمات انجام نشد.");
    } finally {
      setSaving(false);
    }
  };

  return (
    <form className="platform-commission-settings" onSubmit={submit}>
      <header>
        <h2>تنظیمات کارمزد پلتفرم</h2>
        <p>قواعد محاسبه سهم پلتفرم از سفارش‌های فروشگاه‌ها را مدیریت کنید.</p>
      </header>

      <section className="platform-commission-settings__base">
        <h3>قاعده اصلی کارمزد</h3>
        <label>نوع محاسبه
          <select value={value.mode} onChange={event => update("mode", event.target.value as CommissionMode)}>
            <option value="percentage">درصدی</option>
            <option value="fixed">مبلغ ثابت</option>
            <option value="mixed">ترکیبی (ثابت + درصدی)</option>
          </select>
        </label>
        {(value.mode === "percentage" || value.mode === "mixed") && (
          <label>درصد کارمزد
            <input type="number" min="0" max="100" step="0.01" value={value.percentageRate} onChange={event => update("percentageRate", numberValue(event.target.value))} />
          </label>
        )}
        {(value.mode === "fixed" || value.mode === "mixed") && (
          <label>مبلغ ثابت به ازای هر سفارش
            <input type="number" min="0" step="0.01" value={value.fixedAmount} onChange={event => update("fixedAmount", numberValue(event.target.value))} />
          </label>
        )}
        <p className="platform-commission-settings__hint">{effectiveSummary}</p>
      </section>

      <section className="platform-commission-settings__limits">
        <h3>محدوده کارمزد و اجرا</h3>
        <label>حداقل کارمزد
          <input type="number" min="0" step="0.01" value={value.minimumFee} onChange={event => update("minimumFee", numberValue(event.target.value))} />
        </label>
        <label>حداکثر کارمزد (اختیاری)
          <input type="number" min="0" step="0.01" value={value.maximumFee === null ? "" : value.maximumFee} onChange={event => update("maximumFee", event.target.value === "" ? null : numberValue(event.target.value))} placeholder="بدون سقف" />
        </label>
        <label>واحد پول
          <select value={value.currency} onChange={event => update("currency", event.target.value)}>{currencies.map(currency => <option key={currency} value={currency}>{currency}</option>)}</select>
        </label>
        <label>تاریخ شروع اجرا
          <input type="date" value={value.effectiveFrom} onChange={event => update("effectiveFrom", event.target.value)} required />
        </label>
      </section>

      <section className="platform-commission-settings__overrides">
        <h3>کارمزد اختصاصی پلن‌ها</h3>
        <p>در صورت فعال‌سازی، نرخ همان پلن جایگزین نرخ اصلی می‌شود.</p>
        {value.planOverrides.map(override => {
          const plan = plans.find(item => item.id === override.planId);
          return (
            <article key={override.planId} className="commission-plan-row">
              <label className="commission-plan-row__toggle">
                <input type="checkbox" checked={override.enabled} onChange={event => updateOverride(override.planId, { enabled: event.target.checked })} />
                <strong>{plan?.name || override.planId}</strong>
              </label>
              <label>درصد اختصاصی
                <input type="number" min="0" max="100" step="0.01" disabled={!override.enabled} value={override.percentageRate} onChange={event => updateOverride(override.planId, { percentageRate: numberValue(event.target.value) })} />
              </label>
              <label>مبلغ ثابت اختصاصی
                <input type="number" min="0" step="0.01" disabled={!override.enabled} value={override.fixedAmount} onChange={event => updateOverride(override.planId, { fixedAmount: numberValue(event.target.value) })} />
              </label>
            </article>
          );
        })}
        {plans.length === 0 && <p>هنوز پلنی برای تعریف نرخ اختصاصی وجود ندارد.</p>}
      </section>

      {error && <p role="alert" className="form-error">{error}</p>}
      {success && <p role="status" className="form-success">{success}</p>}
      <footer>
        <small>این فرم فقط تنظیمات را به تابع ذخیره‌سازی تحویل می‌دهد؛ اعمال قطعی کارمزد باید در منطق امن Backend و محاسبات سفارش انجام شود.</small>
        <button type="submit" disabled={saving}>{saving ? "در حال ذخیره..." : "ذخیره تنظیمات کارمزد"}</button>
      </footer>
    </form>
  );
}
