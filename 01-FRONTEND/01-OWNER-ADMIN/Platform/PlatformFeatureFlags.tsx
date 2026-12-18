import React, { useMemo, useState } from "react";

export type FeatureFlag = {
  id: string;
  key: string;
  name: string;
  description: string;
  enabled: boolean;
  rolloutPercentage: number;
  allowedPlans: string[];
  environment: "all" | "staging" | "production";
  updatedAt?: string;
};

export type FeatureFlagUpdate = Pick<FeatureFlag, "id" | "enabled" | "rolloutPercentage" | "allowedPlans" | "environment">;
type PlanOption = { id: string; name: string };

type Props = {
  flags: FeatureFlag[];
  plans: PlanOption[];
  onSave: (updates: FeatureFlagUpdate[]) => Promise<void> | void;
  onReset?: (flagId: string) => Promise<void> | void;
};

export default function PlatformFeatureFlags({ flags, plans, onSave, onReset }: Props) {
  const [drafts, setDrafts] = useState<Record<string, FeatureFlagUpdate>>({});
  const [query, setQuery] = useState("");
  const [stateFilter, setStateFilter] = useState<"all" | "enabled" | "disabled">("all");
  const [saving, setSaving] = useState(false);
  const [resettingId, setResettingId] = useState<string | null>(null);
  const [error, setError] = useState("");
  const [notice, setNotice] = useState("");

  const getDraft = (flag: FeatureFlag): FeatureFlagUpdate => drafts[flag.id] || {
    id: flag.id,
    enabled: flag.enabled,
    rolloutPercentage: flag.rolloutPercentage,
    allowedPlans: [...flag.allowedPlans],
    environment: flag.environment
  };

  const filtered = useMemo(() => flags
    .filter(flag => stateFilter === "all" || flag.enabled === (stateFilter === "enabled"))
    .filter(flag => {
      const term = query.trim().toLocaleLowerCase();
      return !term || [flag.name, flag.key, flag.description].some(value => value.toLocaleLowerCase().includes(term));
    }), [flags, stateFilter, query]);

  const changed = flags.filter(flag => {
    const draft = drafts[flag.id];
    if (!draft) return false;
    return draft.enabled !== flag.enabled ||
      draft.rolloutPercentage !== flag.rolloutPercentage ||
      draft.environment !== flag.environment ||
      draft.allowedPlans.join("|") !== flag.allowedPlans.join("|");
  });

  const updateDraft = (flag: FeatureFlag, changes: Partial<FeatureFlagUpdate>) => {
    const current = getDraft(flag);
    setDrafts(value => ({ ...value, [flag.id]: { ...current, ...changes } }));
    setNotice("");
    setError("");
  };

  const togglePlan = (flag: FeatureFlag, planId: string, checked: boolean) => {
    const current = getDraft(flag);
    updateDraft(flag, {
      allowedPlans: checked
        ? Array.from(new Set([...current.allowedPlans, planId]))
        : current.allowedPlans.filter(item => item !== planId)
    });
  };

  const save = async () => {
    if (saving || changed.length === 0) return;
    const invalid = changed.find(flag => {
      const draft = getDraft(flag);
      return !Number.isFinite(draft.rolloutPercentage) || draft.rolloutPercentage < 0 || draft.rolloutPercentage > 100;
    });
    if (invalid) {
      setError("درصد انتشار هر قابلیت باید عددی بین صفر تا صد باشد.");
      return;
    }
    setSaving(true);
    setError("");
    setNotice("");
    try {
      await onSave(changed.map(flag => getDraft(flag)));
      setDrafts({});
      setNotice("تنظیمات قابلیت‌ها برای ذخیره ارسال شدند.");
    } catch (reason) {
      setError(reason instanceof Error ? reason.message : "ذخیره تنظیمات انجام نشد.");
    } finally {
      setSaving(false);
    }
  };

  const reset = async (flag: FeatureFlag) => {
    if (!onReset || resettingId) return;
    setResettingId(flag.id);
    setError("");
    setNotice("");
    try {
      await onReset(flag.id);
      setDrafts(current => {
        const next = { ...current };
        delete next[flag.id];
        return next;
      });
      setNotice("تنظیمات پیش‌فرض قابلیت بازیابی شد.");
    } catch (reason) {
      setError(reason instanceof Error ? reason.message : "بازیابی تنظیمات انجام نشد.");
    } finally {
      setResettingId(null);
    }
  };

  return (
    <section className="platform-feature-flags" aria-labelledby="feature-flags-title">
      <header className="platform-feature-flags__header">
        <div><h2 id="feature-flags-title">کنترل قابلیت‌های پلتفرم</h2><p>انتشار تدریجی قابلیت‌ها و دسترسی پلن‌ها را مدیریت کنید.</p></div>
        <div><strong>{changed.length}</strong><span>تغییر ذخیره‌نشده</span><button type="button" disabled={saving || changed.length === 0} onClick={() => void save()}>{saving ? "در حال ذخیره..." : "ذخیره تغییرات"}</button></div>
      </header>

      <div className="platform-feature-flags__filters">
        <label>جستجو<input value={query} onChange={event => setQuery(event.target.value)} placeholder="نام یا کلید قابلیت..." /></label>
        <label>وضعیت<select value={stateFilter} onChange={event => setStateFilter(event.target.value as typeof stateFilter)}><option value="all">همه</option><option value="enabled">فعال</option><option value="disabled">غیرفعال</option></select></label>
      </div>

      {error && <p className="form-error" role="alert">{error}</p>}
      {notice && <p className="form-success" role="status">{notice}</p>}

      <div className="platform-feature-flags__list">
        {filtered.map(flag => {
          const draft = getDraft(flag);
          return (
            <article className="feature-flag-card" key={flag.id}>
              <header>
                <div><h3>{flag.name}</h3><code>{flag.key}</code><p>{flag.description}</p></div>
                <label className="feature-flag-card__enabled"><input type="checkbox" checked={draft.enabled} onChange={event => updateDraft(flag, { enabled: event.target.checked })} /> فعال</label>
              </header>

              <div className="feature-flag-card__settings">
                <label>درصد انتشار
                  <input type="number" min="0" max="100" step="1" value={draft.rolloutPercentage} onChange={event => updateDraft(flag, { rolloutPercentage: Number(event.target.value) })} />
                </label>
                <label>محیط اجرا
                  <select value={draft.environment} onChange={event => updateDraft(flag, { environment: event.target.value as FeatureFlagUpdate["environment"] })}>
                    <option value="all">همه محیط‌ها</option><option value="staging">آزمایشی</option><option value="production">عملیاتی</option>
                  </select>
                </label>
              </div>

              <fieldset>
                <legend>پلن‌های مجاز</legend>
                {plans.map(plan => (
                  <label key={plan.id}><input type="checkbox" checked={draft.allowedPlans.includes(plan.id)} onChange={event => togglePlan(flag, plan.id, event.target.checked)} /> {plan.name}</label>
                ))}
                {plans.length === 0 && <small>پلنی برای محدودسازی تعریف نشده است.</small>}
              </fieldset>

              <footer>
                <span>{flag.updatedAt ? "آخرین تغییر: " + new Date(flag.updatedAt).toLocaleString("fa-IR") : "هنوز زمان تغییری ثبت نشده"}</span>
                {onReset && <button type="button" disabled={resettingId === flag.id} onClick={() => void reset(flag)}>{resettingId === flag.id ? "در حال بازیابی..." : "بازگردانی"}</button>}
              </footer>
            </article>
          );
        })}
        {filtered.length === 0 && <p className="platform-feature-flags__empty">قابلیتی مطابق جستجو پیدا نشد.</p>}
      </div>

      <aside className="platform-feature-flags__warning">
        این صفحه فقط تنظیمات انتشار را ارسال می‌کند. کنترل دسترسی واقعی باید در Backend بررسی شود؛ مخفی‌کردن دکمه در رابط کاربری به‌تنهایی مجوز امنیتی محسوب نمی‌شود.
      </aside>
    </section>
  );
}
