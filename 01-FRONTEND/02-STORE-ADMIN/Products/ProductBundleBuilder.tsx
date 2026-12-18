import React, { useMemo, useState } from "react";

export type BundleSourceProduct = { id: string; name: string; price: number; currency: string; available: boolean };
export type BundleLineInput = { productId: string; quantity: number };
export type ProductBundleInput = { name: string; description: string; bundlePrice: number; isActive: boolean; items: BundleLineInput[] };

type Props = {
  products: BundleSourceProduct[];
  onSave: (bundle: ProductBundleInput) => Promise<void> | void;
};

export default function ProductBundleBuilder({ products, onSave }: Props) {
  const [name, setName] = useState("");
  const [description, setDescription] = useState("");
  const [bundlePrice, setBundlePrice] = useState("");
  const [isActive, setIsActive] = useState(true);
  const [items, setItems] = useState<BundleLineInput[]>([]);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState("");

  const currency = products[0]?.currency || "EUR";
  const availableProducts = products.filter(product => product.available);
  const subtotal = useMemo(() => items.reduce((sum, line) => {
    const product = products.find(item => item.id === line.productId);
    return sum + (product ? product.price * line.quantity : 0);
  }, 0), [items, products]);
  const parsedBundlePrice = Number(bundlePrice);
  const formatMoney = (amount: number) => new Intl.NumberFormat(undefined, { style: "currency", currency }).format(amount);

  const addProduct = (productId: string) => {
    if (!productId) return;
    setItems(current => {
      const existing = current.find(line => line.productId === productId);
      return existing
        ? current.map(line => line.productId === productId ? { ...line, quantity: line.quantity + 1 } : line)
        : [...current, { productId, quantity: 1 }];
    });
  };

  const updateQuantity = (productId: string, quantity: number) => {
    if (!Number.isInteger(quantity) || quantity < 1) return;
    setItems(current => current.map(line => line.productId === productId ? { ...line, quantity: Math.min(quantity, 99) } : line));
  };

  const removeProduct = (productId: string) => setItems(current => current.filter(line => line.productId !== productId));

  const submit = async (event: React.FormEvent<HTMLFormElement>) => {
    event.preventDefault(); setError("");
    if (!name.trim()) return setError("نام بسته را وارد کنید.");
    if (items.length === 0) return setError("حداقل یک محصول به بسته اضافه کنید.");
    if (!Number.isFinite(parsedBundlePrice) || parsedBundlePrice <= 0) return setError("قیمت بسته باید بیشتر از صفر باشد.");
    if (parsedBundlePrice > subtotal) return setError("قیمت بسته نباید از مجموع قیمت عادی اقلام بیشتر باشد.");
    if (items.some(line => !availableProducts.some(product => product.id === line.productId))) return setError("یکی از محصولات انتخاب‌شده دیگر در دسترس نیست.");

    setSaving(true);
    try {
      await onSave({ name: name.trim(), description: description.trim(), bundlePrice: parsedBundlePrice, isActive, items });
      setName(""); setDescription(""); setBundlePrice(""); setIsActive(true); setItems([]);
    } catch (reason) {
      setError(reason instanceof Error ? reason.message : "ذخیره بسته محصولات ناموفق بود.");
    } finally { setSaving(false); }
  };

  return (
    <form className="product-bundle-builder" onSubmit={submit}>
      <header><h2>ساخت بسته ترکیبی محصولات</h2><p>چند محصول را در یک پیشنهاد ویژه با قیمت بسته‌ای ارائه کنید.</p></header>
      <label>نام بسته<input value={name} onChange={event => setName(event.target.value)} maxLength={100} required placeholder="مثلاً ظرف میوه مهمانی" /></label>
      <label>توضیحات<textarea value={description} onChange={event => setDescription(event.target.value)} rows={3} maxLength={600} /></label>
      <div className="product-bundle-builder__add">
        <label>افزودن محصول<select defaultValue="" onChange={event => { addProduct(event.target.value); event.currentTarget.value = ""; }}><option value="" disabled>انتخاب محصول</option>{availableProducts.map(product => <option key={product.id} value={product.id}>{product.name} — {formatMoney(product.price)}</option>)}</select></label>
      </div>
      <div className="product-bundle-builder__lines">
        {items.map(line => {
          const product = products.find(item => item.id === line.productId);
          if (!product) return null;
          return <div key={line.productId} className="product-bundle-builder__line">
            <span>{product.name}</span>
            <input aria-label={`تعداد ${product.name}`} type="number" min="1" max="99" value={line.quantity} onChange={event => updateQuantity(line.productId, Number(event.target.value))} />
            <strong>{formatMoney(product.price * line.quantity)}</strong>
            <button type="button" onClick={() => removeProduct(line.productId)} aria-label={`حذف ${product.name}`}>حذف</button>
          </div>;
        })}
        {items.length === 0 && <p>هنوز محصولی به این بسته اضافه نشده است.</p>}
      </div>
      <div className="product-bundle-builder__totals"><span>جمع قیمت عادی</span><strong>{formatMoney(subtotal)}</strong></div>
      <label>قیمت نهایی بسته<input type="number" min="0.01" max={subtotal || undefined} step="0.01" value={bundlePrice} onChange={event => setBundlePrice(event.target.value)} required /></label>
      {Number.isFinite(parsedBundlePrice) && parsedBundlePrice > 0 && parsedBundlePrice <= subtotal && <p>صرفه‌جویی مشتری: <strong>{formatMoney(subtotal - parsedBundlePrice)}</strong></p>}
      <label className="product-bundle-builder__toggle"><input type="checkbox" checked={isActive} onChange={event => setIsActive(event.target.checked)} /> فعال بودن بسته پس از ذخیره</label>
      {error && <p className="form-error" role="alert">{error}</p>}
      <button type="submit" disabled={saving || availableProducts.length === 0}>{saving ? "در حال ذخیره…" : "ذخیره بسته"}</button>
    </form>
  );
}
