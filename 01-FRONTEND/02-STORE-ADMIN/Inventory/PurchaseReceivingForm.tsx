import React, { useMemo, useState } from "react";

export type ReceivingProduct = { id: string; name: string; unit: string; currentStock: number; unitCost?: number };
export type StockReceiptInput = { productId: string; quantity: number; unitCost: number; supplier: string; referenceNumber: string; receivedAt: string; expiryDate?: string; note: string };
type Props = { products: ReceivingProduct[]; onSubmit: (receipt: StockReceiptInput) => Promise<void> | void };

export default function PurchaseReceivingForm({ products, onSubmit }: Props) {
  const [productId, setProductId] = useState(products[0]?.id ?? "");
  const [quantity, setQuantity] = useState("1");
  const [unitCost, setUnitCost] = useState(String(products[0]?.unitCost ?? ""));
  const [supplier, setSupplier] = useState("");
  const [referenceNumber, setReferenceNumber] = useState("");
  const [receivedAt, setReceivedAt] = useState(new Date().toISOString().slice(0, 10));
  const [expiryDate, setExpiryDate] = useState("");
  const [note, setNote] = useState("");
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState("");
  const selectedProduct = products.find(product => product.id === productId);
  const parsedQuantity = Number(quantity);
  const parsedCost = Number(unitCost);
  const lineTotal = useMemo(() => (Number.isFinite(parsedQuantity) && Number.isFinite(parsedCost) ? parsedQuantity * parsedCost : 0), [parsedQuantity, parsedCost]);

  const submit = async (event: React.FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    setError("");
    if (!selectedProduct) return setError("لطفاً یک محصول معتبر انتخاب کنید.");
    if (!Number.isFinite(parsedQuantity) || parsedQuantity <= 0) return setError("مقدار ورودی باید بیشتر از صفر باشد.");
    if (!Number.isFinite(parsedCost) || parsedCost < 0) return setError("بهای واحد را به‌درستی وارد کنید.");
    if (!supplier.trim()) return setError("نام تأمین‌کننده الزامی است.");
    if (!receivedAt) return setError("تاریخ دریافت را مشخص کنید.");
    if (expiryDate && expiryDate < receivedAt) return setError("تاریخ انقضا نمی‌تواند پیش از تاریخ دریافت باشد.");

    setSaving(true);
    try {
      await onSubmit({ productId, quantity: parsedQuantity, unitCost: parsedCost, supplier: supplier.trim(), referenceNumber: referenceNumber.trim(), receivedAt, ...(expiryDate ? { expiryDate } : {}), note: note.trim() });
      setQuantity("1");
      setSupplier("");
      setReferenceNumber("");
      setExpiryDate("");
      setNote("");
    } catch (reason) {
      setError(reason instanceof Error ? reason.message : "ثبت رسید انبار ناموفق بود.");
    } finally {
      setSaving(false);
    }
  };

  return <form className="purchase-receiving-form" onSubmit={submit}>
    <header><h2>ثبت ورود خرید به انبار</h2><p>با ثبت رسید، مقدار ورودی به موجودی محصول افزوده می‌شود.</p></header>
    <label>محصول
      <select value={productId} onChange={event => { const next = products.find(p => p.id === event.target.value); setProductId(event.target.value); setUnitCost(String(next?.unitCost ?? "")); }}>
        {products.length === 0 && <option value="">محصولی موجود نیست</option>}
        {products.map(product => <option key={product.id} value={product.id}>{product.name} — موجودی فعلی: {product.currentStock} {product.unit}</option>)}
      </select>
    </label>
    <div className="purchase-receiving-form__grid">
      <label>مقدار ورودی ({selectedProduct?.unit ?? "واحد"})<input type="number" min="0.001" step="any" value={quantity} onChange={event => setQuantity(event.target.value)} required /></label>
      <label>بهای خرید هر واحد<input type="number" min="0" step="0.01" value={unitCost} onChange={event => setUnitCost(event.target.value)} required /></label>
    </div>
    <p className="purchase-receiving-form__total">ارزش این رسید: <strong>{new Intl.NumberFormat(undefined, { maximumFractionDigits: 2 }).format(lineTotal)}</strong></p>
    <label>تأمین‌کننده<input value={supplier} onChange={event => setSupplier(event.target.value)} maxLength={120} required /></label>
    <div className="purchase-receiving-form__grid">
      <label>شماره فاکتور / مرجع<input value={referenceNumber} onChange={event => setReferenceNumber(event.target.value)} maxLength={80} /></label>
      <label>تاریخ دریافت<input type="date" value={receivedAt} onChange={event => setReceivedAt(event.target.value)} required /></label>
    </div>
    <label>تاریخ انقضا (اختیاری)<input type="date" value={expiryDate} onChange={event => setExpiryDate(event.target.value)} /></label>
    <label>توضیحات<textarea rows={3} value={note} onChange={event => setNote(event.target.value)} maxLength={1000} /></label>
    {error && <p role="alert" className="form-error">{error}</p>}
    <button type="submit" disabled={saving || products.length === 0}>{saving ? "در حال ثبت…" : "ثبت رسید و افزایش موجودی"}</button>
  </form>;
}
