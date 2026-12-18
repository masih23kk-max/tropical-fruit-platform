import React, { useState } from "react";

export type StoreDetailProduct = { id: string; name: string; description?: string; price: number; imageUrl?: string; category?: string; available?: boolean };
export type StoreDetailInfo = { id: string; name: string; logoUrl?: string; coverUrl?: string; description?: string; rating?: number; reviewCount?: number; address?: string; openingLabel?: string; deliveryAvailable?: boolean; pickupAvailable?: boolean; minimumOrder?: number; products: StoreDetailProduct[] };
type Props = { store: StoreDetailInfo; onBack?: () => void; onAddProduct?: (product: StoreDetailProduct) => void; onStartArrangement?: () => void };
const money = (n: number) => new Intl.NumberFormat("fa-IR").format(n) + " تومان";
export default function StoreDetail({ store, onBack, onAddProduct, onStartArrangement }: Props) {
  const [category, setCategory] = useState("همه");
  const categories = ["همه", ...Array.from(new Set(store.products.map(p => p.category).filter(Boolean) as string[]))];
  const products = store.products.filter(p => (category === "همه" || p.category === category) && p.available !== false);
  return <main className="min-h-screen bg-[#11101b] text-white">
    <div className="relative h-56 overflow-hidden bg-gradient-to-br from-violet-900 via-[#242039] to-emerald-900">
      {store.coverUrl && <img src={store.coverUrl} alt={store.name} className="absolute inset-0 h-full w-full object-cover opacity-50" />}
      <div className="absolute inset-0 bg-gradient-to-t from-[#11101b] to-transparent" />
      <button onClick={onBack} className="absolute left-4 top-4 rounded-full border border-white/15 bg-black/30 px-4 py-2 backdrop-blur">بازگشت</button>
    </div>
    <section className="mx-auto -mt-12 relative max-w-5xl px-4">
      <div className="flex flex-wrap items-end gap-4">
        <div className="grid h-24 w-24 place-items-center overflow-hidden rounded-3xl border border-white/15 bg-[#211d33] shadow-xl">{store.logoUrl ? <img src={store.logoUrl} alt="لوگوی فروشگاه" className="h-full w-full object-cover"/> : <span className="text-3xl">🍍</span>}</div>
        <div className="flex-1 pb-2"><h1 className="text-2xl font-bold">{store.name}</h1><p className="mt-1 text-sm text-white/60">{store.description}</p><p className="mt-2 text-sm text-amber-300">★ {store.rating?.toFixed(1) ?? "جدید"} <span className="text-white/50">({store.reviewCount ?? 0} نظر)</span></p></div>
        <div className="flex gap-2 pb-2 text-xs"><span className="rounded-full bg-emerald-400/10 px-3 py-2 text-emerald-300">{store.pickupAvailable ? "تحویل حضوری" : ""}</span><span className="rounded-full bg-sky-400/10 px-3 py-2 text-sky-300">{store.deliveryAvailable ? "ارسال" : ""}</span></div>
      </div>
      <div className="mt-5 grid gap-3 rounded-2xl border border-white/10 bg-white/[0.04] p-4 sm:grid-cols-2"><div><p className="text-xs text-white/45">نشانی</p><p className="mt-1 text-sm">{store.address || "نشانی ثبت نشده"}</p></div><div><p className="text-xs text-white/45">وضعیت فعالیت</p><p className="mt-1 text-sm">{store.openingLabel || "ساعات کاری در پروفایل فروشگاه"}</p></div>{store.minimumOrder != null && <div><p className="text-xs text-white/45">حداقل سفارش</p><p className="mt-1 text-sm">{money(store.minimumOrder)}</p></div>}</div>
      <div className="mt-7 flex flex-wrap items-center justify-between gap-3"><h2 className="text-xl font-semibold">محصولات و میوه‌آرایی‌ها</h2><button onClick={onStartArrangement} className="rounded-xl bg-gradient-to-r from-violet-500 to-emerald-400 px-4 py-2 font-semibold text-[#11101b]">طراحی میوه‌آرایی دلخواه</button></div>
      <div className="mt-4 flex flex-wrap gap-2">{categories.map(c => <button key={c} onClick={() => setCategory(c)} className={`rounded-full border px-4 py-2 text-sm ${category === c ? "border-violet-400 bg-violet-500/20 text-violet-200" : "border-white/10 bg-white/5 text-white/60"}`}>{c}</button>)}</div>
      <div className="mt-4 grid gap-4 pb-10 sm:grid-cols-2 lg:grid-cols-3">{products.map(p => <article key={p.id} className="overflow-hidden rounded-2xl border border-white/10 bg-[#1c1a2a]">{p.imageUrl ? <img src={p.imageUrl} alt={p.name} className="h-40 w-full object-cover"/> : <div className="grid h-40 place-items-center bg-gradient-to-br from-violet-900/50 to-emerald-900/40 text-4xl">🍓🍇</div>}<div className="p-4"><h3 className="font-semibold">{p.name}</h3><p className="mt-1 min-h-10 text-sm text-white/55">{p.description || "ترکیبی تازه و آماده سفارش"}</p><div className="mt-3 flex items-center justify-between"><strong className="text-emerald-300">{money(p.price)}</strong><button onClick={() => onAddProduct?.(p)} className="rounded-lg bg-white/10 px-3 py-2 text-sm hover:bg-white/15">افزودن</button></div></div></article>)}</div>
      {products.length === 0 && <p className="py-12 text-center text-white/50">در این دسته محصول فعالی وجود ندارد.</p>}
    </section>
  </main>;
}