import React, { useMemo, useState } from "react";

type Fruit = { id: string; label: string; emoji: string; pricePerKg: number };
const fruits: Fruit[] = [
  { id: "mango", label: "انبه", emoji: "🥭", pricePerKg: 420000 },
  { id: "pineapple", label: "آناناس", emoji: "🍍", pricePerKg: 350000 },
  { id: "strawberry", label: "توت‌فرنگی", emoji: "🍓", pricePerKg: 280000 },
  { id: "kiwi", label: "کیوی", emoji: "🥝", pricePerKg: 190000 },
  { id: "grape", label: "انگور", emoji: "🍇", pricePerKg: 240000 },
  { id: "orange", label: "پرتقال", emoji: "🍊", pricePerKg: 160000 },
];
const vessels = [{ id: "glass", label: "کاسه شیشه‌ای", price: 180000 }, { id: "bamboo", label: "ظرف بامبو", price: 240000 }, { id: "ceramic", label: "ظرف سرامیکی", price: 320000 }];
const decor = [{ id: "choco", label: "روکش شکلات", price: 90000 }, { id: "mint", label: "برگ نعنا", price: 35000 }, { id: "ribbon", label: "روبان هدیه", price: 65000 }];

export default function ArrangementBuilder({ onAddToCart }: { onAddToCart?: (order: { vessel: string; fruits: string[]; decorations: string[]; total: number }) => void }) {
  const [step, setStep] = useState(0);
  const [vessel, setVessel] = useState("glass");
  const [selectedFruit, setSelectedFruit] = useState<string[]>(["mango", "strawberry"]);
  const [decorations, setDecorations] = useState<string[]>([]);
  const total = useMemo(() => vessels.find(v => v.id === vessel)!.price + selectedFruit.reduce((sum, id) => sum + (fruits.find(f => f.id === id)?.pricePerKg ?? 0) * 0.25, 0) + decorations.reduce((sum, id) => sum + (decor.find(d => d.id === id)?.price ?? 0), 0), [vessel, selectedFruit, decorations]);
  const toggle = (id: string, values: string[], setter: (next: string[]) => void) => setter(values.includes(id) ? values.filter(v => v !== id) : [...values, id]);
  const steps = ["ظرف", "میوه‌ها", "تزئینات", "پیش‌نمایش"];
  return <main className="min-h-screen bg-[#11101b] text-white p-5 md:p-8" dir="rtl">
    <header className="mx-auto max-w-6xl"><p className="text-emerald-300 text-sm">TROPICAL MODERN · طراح میوه‌آرایی</p><h1 className="text-3xl font-bold mt-2">ترکیب دلخواهت را بساز ✨</h1>
      <nav className="flex flex-wrap gap-2 my-6">{steps.map((s,i)=><button key={s} onClick={()=>setStep(i)} className={`rounded-full px-4 py-2 border ${step===i?"border-violet-400 bg-violet-500/20":"border-white/10 bg-white/5"}`}>{i+1}. {s}</button>)}</nav></header>
    <section className="mx-auto max-w-6xl grid lg:grid-cols-[1fr_340px] gap-5">
      <div className="rounded-3xl border border-white/10 bg-white/[0.04] p-6">
        {step===0 && <><h2 className="text-xl font-semibold mb-4">ظرف میوه‌آرایی را انتخاب کن</h2><div className="grid sm:grid-cols-3 gap-3">{vessels.map(v=><button key={v.id} onClick={()=>setVessel(v.id)} className={`p-5 rounded-2xl border text-right ${vessel===v.id?"border-violet-400 bg-violet-500/15":"border-white/10"}`}><div className="text-4xl mb-3">{v.id==="glass"?"🥣":v.id==="bamboo"?"🧺":"🍵"}</div><b>{v.label}</b><p className="text-emerald-300 mt-2">{v.price.toLocaleString("fa-IR")} تومان</p></button>)}</div></>}
        {step===1 && <><h2 className="text-xl font-semibold mb-4">میوه‌ها را انتخاب کن (هر انتخاب ۲۵۰ گرم)</h2><div className="grid sm:grid-cols-3 gap-3">{fruits.map(f=><button key={f.id} onClick={()=>toggle(f.id,selectedFruit,setSelectedFruit)} className={`p-4 rounded-2xl border ${selectedFruit.includes(f.id)?"border-emerald-300 bg-emerald-500/10":"border-white/10"}`}><span className="text-4xl">{f.emoji}</span><p className="mt-2 font-semibold">{f.label}</p><small className="text-white/60">{f.pricePerKg.toLocaleString("fa-IR")} تومان/کیلو</small></button>)}</div></>}
        {step===2 && <><h2 className="text-xl font-semibold mb-4">تزئینات تکمیلی</h2><div className="grid sm:grid-cols-3 gap-3">{decor.map(d=><button key={d.id} onClick={()=>toggle(d.id,decorations,setDecorations)} className={`p-5 rounded-2xl border text-right ${decorations.includes(d.id)?"border-orange-300 bg-orange-500/10":"border-white/10"}`}><b>{d.label}</b><p className="text-orange-200 mt-2">{d.price.toLocaleString("fa-IR")} تومان</p></button>)}</div></>}
        {step===3 && <div className="text-center py-8"><div className="text-8xl animate-pulse">🍓🥭🍍</div><h2 className="text-2xl font-bold mt-5">پیش‌نمایش ترکیب تو</h2><p className="text-white/60 mt-2">{vessels.find(v=>v.id===vessel)?.label} · {selectedFruit.length} نوع میوه · {decorations.length} تزئین</p><p className="text-emerald-300 mt-4">آماده ثبت سفارش</p></div>}
        <div className="flex justify-between mt-8"><button disabled={step===0} onClick={()=>setStep(s=>s-1)} className="px-5 py-3 rounded-xl bg-white/5 disabled:opacity-30">مرحله قبل</button><button onClick={()=>step<3?setStep(s=>s+1):onAddToCart?.({vessel,fruits:selectedFruit,decorations,total})} className="px-5 py-3 rounded-xl bg-violet-500 hover:bg-violet-400 font-semibold">{step===3?"افزودن به سبد":"مرحله بعد"}</button></div>
      </div>
      <aside className="rounded-3xl border border-white/10 bg-[#1c1a2a] p-6 h-fit sticky top-4"><p className="text-white/60">جمع کل لحظه‌ای</p><strong className="text-3xl text-emerald-300 block my-3">{Math.round(total).toLocaleString("fa-IR")} <small className="text-base">تومان</small></strong><div className="border-t border-white/10 pt-4 text-sm text-white/60 space-y-2"><p>ظرف: {vessels.find(v=>v.id===vessel)?.label}</p><p>میوه‌های انتخابی: {selectedFruit.length} مورد</p><p>تزئینات: {decorations.length} مورد</p></div></aside>
    </section>
  </main>;
}