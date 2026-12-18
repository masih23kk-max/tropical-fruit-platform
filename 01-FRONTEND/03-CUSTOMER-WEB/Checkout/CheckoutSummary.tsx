import React from "react";

export type CheckoutLine = { id: string; label: string; quantity: number; unitPrice: number };
type Props = { lines: CheckoutLine[]; discountAmount?: number; taxRate?: number; currency?: string; onContinue?: () => void; continueLabel?: string; disabled?: boolean };

const money = (value: number, currency: string) => new Intl.NumberFormat(undefined, { style: "currency", currency }).format(value);

export default function CheckoutSummary({ lines, discountAmount = 0, taxRate = 0, currency = "EUR", onContinue, continueLabel = "ادامه پرداخت", disabled = false }: Props) {
  const subtotal = lines.reduce((sum, line) => sum + Math.max(0, line.quantity) * Math.max(0, line.unitPrice), 0);
  const discount = Math.min(subtotal, Math.max(0, discountAmount));
  const taxable = Math.max(0, subtotal - discount);
  const tax = taxable * Math.max(0, taxRate) / 100;
  const total = taxable + tax;
  return <section className="checkout-summary" aria-labelledby="checkout-summary-title">
    <h2 id="checkout-summary-title">خلاصه سفارش</h2>
    <ul>{lines.map(line => <li key={line.id}><span>{line.label} × {line.quantity}</span><strong>{money(line.quantity * line.unitPrice, currency)}</strong></li>)}</ul>
    <dl><div><dt>جمع کالاها</dt><dd>{money(subtotal, currency)}</dd></div>
      {discount > 0 && <div><dt>تخفیف</dt><dd>−{money(discount, currency)}</dd></div>}
      {taxRate > 0 && <div><dt>مالیات ({taxRate}٪)</dt><dd>{money(tax, currency)}</dd></div>}
      <div className="checkout-summary__total"><dt>مبلغ نهایی</dt><dd>{money(total, currency)}</dd></div>
    </dl>
    <button type="button" disabled={disabled || lines.length === 0} onClick={onContinue}>{continueLabel}</button>
  </section>;
}
