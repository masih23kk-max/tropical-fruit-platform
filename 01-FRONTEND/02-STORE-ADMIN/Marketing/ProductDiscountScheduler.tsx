import React, { useMemo, useState } from "react";

export type DiscountProduct = { id: string; name: string; price: number; currency: string };
export type ProductDiscountInput = { productId: string; title: string; discountType: "percentage" | "fixed"; discountValue: number; startsAt: string; endsAt: string; isActive: boolean };
type Props = { products: DiscountProduct[]; onSave: (discount: ProductDiscountInput) => Promise<void> | void };

export default function ProductDiscountScheduler({ products, onSave }: Props) {
  const [productId, setProductId] = useState(products[0]?.id ?? "");
  const [title, setTitle] = useState("");
  const [discountType, setDiscountType] = useState<"percentage" | "fixed">("percentage");
  const [discountValue, setDiscountValue] = useState("10");
  const [startsAt, setStartsAt] = useState("");
  const [endsAt, setEndsAt] = useState("");
  const [isActive, setIsActive] = useState(true);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState("");
  const product = products.find(item => item.id === productId);
  const value = Number(discountValue);
  const preview = useMemo(() => {
    if (!product || !Number.isFinite(value) || value <= 0) return null;
    const reduction = discountType === "percentage" ? product.price * Math.min(value, 100) / 100 : Math.min(value, product.price);
    return { reduction, finalPrice: Math.max(0, product.price - reduction) };
  }, [product, value, discountType]);

  const submit = async (event: React.FormEvent<HTMLFormElement>) => {
    event.preventDefault(); setError("");
    if (!product) return setError("یک محصول معتبر انتخاب کنید.");
    if (!title.trim()) return setError("عنوان تخفیف الزامی است.");
    if (!Number.isFinite(value) || value <= 0) return setError("مقدار تخفیف باید بیشتر از صفر باشد.");
    if (discountType === "percentage" && value > 100) return setError("تخفیف درصدی نمی‌تواند بیشتر از ۱۰۰ درصد باشد.");
    if (discountType === "fixed" && value > product.price) return setError("تخفیف مبلغی نمی‌تواند از قیمت محصول بیشتر باشد.");
    if (!startsAt || !endsAt || new Date(endsAt).getTime() <= new Date(startsAt).getTime()) return setError("زمان پایان باید بعد از زمان شروع باشد.");
    setSaving(true);
    try {
      await onSave({ productId, title: title.trim(), discountType, discountValue: value, startsAt, endsAt, isActive });
      setTitle(""); setDiscountValue("10"); setStartsAt(""); setEndsAt(""); setIsActive(true);
    } catch (reason) {
      setError(reason instanceof Error ? reason.message : "ذخیره تخفیف ناموفق بود.");
    } finally { setSaving(false); }
  };

  const formatMoney = (amount: number) => product ? new Intl.NumberFormat(undefined, { style: "currency", currency: product.currency }).format(amount) : "";
  return <form className="product-discount-scheduler" onSubmit={submit}>
    <header><h2>زمان‌بندی تخفیف محصول</h2><p>تخفیف با بازه زمانی مشخص برای یک محصول تعریف کنید.</p></header>
    <label>محصول<select value={productId} onChange={event => setProductId(event.target.value)}>{products.length === 0 && <option value="">محصولی موجود نیست</option>}{products.map(item => <option key={item.id} value={item.id}>{item.name} — {formatMoney(item.price)}</option>)}</select></label>
    <label>عنوان کمپین<input value={title} onChange={event => setTitle(event.target.value)} maxLength={100} placeholder="مثلاً تخفیف آخر هفته" required /></label>
    <div className="product-discount-scheduler__grid">
      <label>نوع تخفیف<select value={discountType} onChange={event => setDiscountType(event.target.value as typeof discountType)}><option value="percentage">درصدی</option><option value="fixed">مبلغ ثابت</option></select></label>
      <label>مقدار تخفیف<input type="number" min="0.01" step="0.01" value={discountValue} onChange={event => setDiscountValue(event.target.value)} required /></label>
    </div>
    {preview && <div className="product-discount-scheduler__preview"><span>قیمت اصلی: {formatMoney(product!.price)}</span><span>قیمت پس از تخفیف: <strong>{formatMoney(preview.finalPrice)}</strong></span></div>}
    <div className="product-discount-scheduler__grid">
      <label>شروع تخفیف<input type="datetime-local" value={startsAt} onChange={event => setStartsAt(event.target.value)} required /></label>
      <label>پایان تخفیف<input type="datetime-local" value={endsAt} onChange={event => setEndsAt(event.target.value)} required /></label>
    </div>
    <label className="product-discount-scheduler__toggle"><input type="checkbox" checked={isActive} onChange={event => setIsActive(event.target.checked)} /> فعال‌سازی پس از ذخیره</label>
    {error && <p role="alert" className="form-error">{error}</p>}
    <button type="submit" disabled={saving || products.length === 0}>{saving ? "در حال ذخیره…" : "ذخیره زمان‌بندی تخفیف"}</button>
  </form>;
}
