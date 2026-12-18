import React, { useState } from "react";

export type PromoValidation = {
  code: string;
  discountAmount: number;
  description?: string;
};

type Props = {
  currency: string;
  subtotal: number;
  appliedPromo?: PromoValidation | null;
  onApply: (code: string) => Promise<PromoValidation>;
  onRemove?: () => void;
};

export default function PromoCodeEntry({ currency, subtotal, appliedPromo = null, onApply, onRemove }: Props) {
  const [code, setCode] = useState("");
  const [pending, setPending] = useState(false);
  const [error, setError] = useState("");
  const [localApplied, setLocalApplied] = useState<PromoValidation | null>(appliedPromo);

  React.useEffect(() => setLocalApplied(appliedPromo), [appliedPromo]);

  const formatMoney = (amount: number) =>
    new Intl.NumberFormat(undefined, { style: "currency", currency }).format(Math.max(0, amount));

  const apply = async (event: React.FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    const normalized = code.trim().toUpperCase();
    if (!normalized) {
      setError("کد تخفیف را وارد کنید.");
      return;
    }
    setPending(true);
    setError("");
    try {
      const result = await onApply(normalized);
      if (!result.code || !Number.isFinite(result.discountAmount) || result.discountAmount <= 0) {
        throw new Error("پاسخ معتبر برای کد تخفیف دریافت نشد.");
      }
      setLocalApplied({ ...result, discountAmount: Math.min(subtotal, result.discountAmount) });
      setCode("");
    } catch (reason) {
      setError(reason instanceof Error ? reason.message : "امکان بررسی کد تخفیف وجود ندارد.");
    } finally {
      setPending(false);
    }
  };

  const remove = () => {
    setLocalApplied(null);
    setError("");
    onRemove?.();
  };

  return (
    <section className="promo-code-entry" aria-labelledby="promo-code-title">
      <h3 id="promo-code-title">کد تخفیف</h3>
      {localApplied ? (
        <div className="promo-code-entry__applied" role="status">
          <div>
            <strong>{localApplied.code}</strong>
            <span>{localApplied.description || "کد تخفیف با موفقیت اعمال شد."}</span>
            <b>−{formatMoney(Math.min(subtotal, localApplied.discountAmount))}</b>
          </div>
          <button type="button" onClick={remove} disabled={pending}>حذف کد</button>
        </div>
      ) : (
        <form onSubmit={apply}>
          <label htmlFor="checkout-promo-code">کد را وارد کنید</label>
          <div className="promo-code-entry__row">
            <input id="checkout-promo-code" value={code} onChange={event => setCode(event.target.value)} maxLength={40} autoCapitalize="characters" autoComplete="off" placeholder="مثلاً TROPICAL10" />
            <button type="submit" disabled={pending || !code.trim()}>{pending ? "در حال بررسی…" : "اعمال کد"}</button>
          </div>
        </form>
      )}
      {error && <p className="form-error" role="alert">{error}</p>}
      <p className="promo-code-entry__subtotal">جمع کالاها: {formatMoney(subtotal)}</p>
    </section>
  );
}
