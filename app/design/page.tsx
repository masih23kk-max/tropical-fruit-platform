"use client";

import Link from "next/link";
import { useMemo, useState } from "react";
import { ArrowRight, ArrowLeft, Check, ChevronLeft, Sparkles, Plus, Minus } from "lucide-react";
import styles from "./design.module.css";

const bowls = [
  { id: "classic", name: "ظرف کلاسیک", size: "۲۰", price: 180000, icon: "🥣", note: "مناسب دورهمی‌های کوچک" },
  { id: "wood", name: "ظرف چوبی", size: "۳۰", price: 320000, icon: "🪵", note: "گرم و طبیعی" },
  { id: "glass", name: "ظرف شیشه‌ای", size: "۴۰", price: 450000, icon: "🍽️", note: "انتخابی شیک و مجلسی" },
  { id: "luxury", name: "ظرف ویژه", size: "۵۰", price: 690000, icon: "✨", note: "برای چیدمان‌های باشکوه" },
];

const fruits = [
  { id: "mango", name: "انبه", icon: "🥭", price: 85000, unit: "عدد" },
  { id: "pineapple", name: "آناناس", icon: "🍍", price: 120000, unit: "عدد" },
  { id: "strawberry", name: "توت‌فرنگی", icon: "🍓", price: 95000, unit: "بسته" },
  { id: "kiwi", name: "کیوی", icon: "🥝", price: 45000, unit: "عدد" },
  { id: "watermelon", name: "هندوانه", icon: "🍉", price: 70000, unit: "برش" },
  { id: "grapes", name: "انگور", icon: "🍇", price: 65000, unit: "خوشه" },
];

const decorations = [
  { id: "chocolate", name: "سس شکلات", icon: "🍫", price: 60000 },
  { id: "mint", name: "برگ نعناع تازه", icon: "🌿", price: 35000 },
  { id: "flower", name: "گل خوراکی", icon: "🌸", price: 90000 },
  { id: "coconut", name: "پودر نارگیل", icon: "🥥", price: 45000 },
];

const money = (value: number) => value.toLocaleString("fa-IR") + " تومان";

export default function DesignPage() {
  const [selected, setSelected] = useState("wood");
  const [size, setSize] = useState("۳۰");
  const [stage, setStage] = useState<1 | 2 | 3>(1);
  const [quantities, setQuantities] = useState<Record<string, number>>({});
  const current = bowls.find((b) => b.id === selected)!;
  const fruitTotal = useMemo(
    () => fruits.reduce((sum, fruit) => sum + fruit.price * (quantities[fruit.id] ?? 0), 0),
    [quantities],
  );
  const decorationTotal = decorations.reduce((sum, item) => sum + item.price * (quantities["decor-" + item.id] ?? 0), 0);
  const total = current.price + fruitTotal + decorationTotal;
  const selectedFruitCount = Object.values(quantities).reduce((sum, quantity) => sum + quantity, 0);

  function changeQuantity(id: string, delta: number) {
    setQuantities((previous) => {
      const next = Math.max(0, Math.min(99, (previous[id] ?? 0) + delta));
      return { ...previous, [id]: next };
    });
  }

  return (
    <main className={styles.page}>
      <header className={styles.header}>
        <Link href="/" className={styles.brand}><span>F✳</span><b>FreshJoy</b></Link>
        <Link href="/" className={styles.back}><ArrowRight size={17}/> بازگشت به خانه</Link>
      </header>
      <div className={styles.progress}><span style={{ width: stage === 1 ? "12.5%" : stage === 2 ? "25%" : "37.5%" }}/></div>
      <div className={styles.wrap}>
        <div className={styles.intro}>
          <span className={styles.eyebrow}><Sparkles size={15}/> طراحی اختصاصی تو</span>
          <h1>{stage === 1 ? <>اول ظرفی انتخاب کن<br/><em>که قصه‌ات را در آن بچینیم.</em></> : <>میوه‌های تازه را انتخاب کن<br/><em>و ترکیب دلخواهت را بساز.</em></>}</h1>
          <p>{stage === 1 ? "ظرف و اندازه مناسب را انتخاب کن. در قدم‌های بعدی میوه‌ها و تزئینات دلخواهت را اضافه می‌کنیم." : stage === 2 ? "تعداد هر میوه را مشخص کن؛ جمع قیمت ظرف و میوه‌ها هم‌زمان به‌روزرسانی می‌شود." : "تزئینات دلخواهت را انتخاب کن تا ترکیب نهایی شکل بگیرد."}</p>
        </div>
        <div className={styles.step}><span>{stage === 1 ? "۰۱" : stage === 2 ? "۰۲" : "۰۳"}</span><div><b>{stage === 1 ? "انتخاب ظرف و اندازه" : stage === 2 ? "انتخاب میوه‌های پایه" : "تزئینات نهایی"}</b><small>مرحله {stage} از ۸</small></div></div>
        <div className={styles.layout}>
          <section className={styles.options}>
            {stage === 1 ? <>
              <div className={styles.sectionTitle}><h2>ظرف مورد علاقه‌ات</h2><span>۴ انتخاب</span></div>
              <div className={styles.grid}>
                {bowls.map((b) => <button key={b.id} onClick={() => { setSelected(b.id); setSize(b.size); }} className={selected === b.id ? styles.cardActive : styles.card}>
                  <span className={styles.check}>{selected === b.id && <Check size={14}/>}</span>
                  <span className={styles.bowl}>{b.icon}</span><b>{b.name}</b><small>{b.note}</small><strong>{money(b.price)}</strong>
                </button>)}
              </div>
              <div className={styles.sectionTitle}><h2>اندازه ظرف</h2><span>قابل تغییر</span></div>
              <div className={styles.sizes}>{["۲۰","۳۰","۴۰","۵۰"].map((s) => <button key={s} onClick={() => setSize(s)} className={size === s ? styles.sizeActive : styles.size}>{s}<small>سانتی‌متر</small></button>)}</div>
              <div className={styles.tip}><Sparkles size={17}/><span>اندازه انتخابی: {size} سانتی‌متر. قیمت ظرف با انتخاب مدل آن تعیین می‌شود.</span></div>
            </> : stage === 2 ? <>
              <div className={styles.sectionTitle}><h2>میوه‌های پایه</h2><span>{selectedFruitCount.toLocaleString("fa-IR")} واحد انتخاب‌شده</span></div>
              <div style={{ display: "grid", gridTemplateColumns: "repeat(auto-fit,minmax(210px,1fr))", gap: 12 }}>
                {fruits.map((fruit) => {
                  const quantity = quantities[fruit.id] ?? 0;
                  return <article key={fruit.id} style={{ border: quantity ? "1.5px solid #245b43" : "1px solid #e9e6dd", borderRadius: 15, padding: 14, background: quantity ? "#f5f8f0" : "#fff", display: "flex", flexDirection: "column", gap: 9 }}>
                    <div style={{ display: "flex", alignItems: "center", gap: 10 }}>
                      <span style={{ fontSize: 36 }}>{fruit.icon}</span><div><b style={{ display: "block", fontSize: 13 }}>{fruit.name}</b><small style={{ color: "#879086", fontSize: 10 }}>{money(fruit.price)} / {fruit.unit}</small></div>
                    </div>
                    <div style={{ display: "flex", alignItems: "center", justifyContent: "space-between", marginTop: 4 }}>
                      <span style={{ fontSize: 11, color: "#7a8378" }}>تعداد</span>
                      <div style={{ display: "flex", alignItems: "center", gap: 12 }}>
                        <button aria-label={"کاهش " + fruit.name} disabled={quantity === 0} onClick={() => changeQuantity(fruit.id, -1)} style={quantityButton}><Minus size={14}/></button>
                        <b style={{ minWidth: 18, textAlign: "center" }}>{quantity.toLocaleString("fa-IR")}</b>
                        <button aria-label={"افزایش " + fruit.name} onClick={() => changeQuantity(fruit.id, 1)} style={quantityButton}><Plus size={14}/></button>
                      </div>
                    </div>
                    {quantity > 0 && <small style={{ color: "#245b43", fontWeight: 700 }}>{money(fruit.price * quantity)}</small>}
                  </article>;
                })}
              </div>
              <div className={styles.tip}><Sparkles size={17}/><span>این فهرست نمونه اولیه است؛ در نسخه متصل به فروشگاه، گزینه‌ها و قیمت‌ها از کاتالوگ همان فروشگاه خوانده می‌شوند.</span></div>
            </> : <>
              <div className={styles.sectionTitle}><h2>تزئینات و تکمیل چیدمان</h2><span>انتخاب اختیاری</span></div>
              <div style={{ display: "grid", gridTemplateColumns: "repeat(auto-fit,minmax(170px,1fr))", gap: 12 }}>
                {decorations.map((item) => {
                  const quantity = quantities["decor-" + item.id] ?? 0;
                  return <button key={item.id} onClick={() => changeQuantity("decor-" + item.id, quantity ? -quantity : 1)} style={{ border: quantity ? "1.5px solid #245b43" : "1px solid #e9e6dd", borderRadius: 15, padding: 15, background: quantity ? "#f5f8f0" : "#fff", color: "#28392e", textAlign: "right", display: "flex", flexDirection: "column", gap: 8 }}>
                    <span style={{ fontSize: 34 }}>{item.icon}</span><b style={{ fontSize: 12 }}>{item.name}</b><small style={{ color: "#879086" }}>{money(item.price)}</small><span style={{ fontSize: 10, color: "#245b43", fontWeight: 700 }}>{quantity ? "✓ انتخاب شده" : "افزودن به چیدمان"}</span>
                  </button>;
                })}
              </div>
              <div className={styles.tip}><Sparkles size={17}/><span>تزئینات قابل انتخاب یا حذف‌اند؛ پیش‌نمایش نهایی و ثبت سفارش هنوز در مراحل بعدی توسعه قرار دارد.</span></div>
            </>
          </section>
          <aside className={styles.preview}>
            <span className={styles.previewLabel}>پیش‌نمایش انتخاب تو</span>
            <div className={styles.previewBowl}>{current.icon}</div>
            <h3>{current.name}</h3><p>{size} سانتی‌متر</p>
            {stage >= 2 && <div style={{ display: "flex", justifyContent: "center", flexWrap: "wrap", gap: 5, marginTop: 10 }}>{fruits.filter(f => (quantities[f.id] ?? 0) > 0).map(f => <span key={f.id} title={f.name} style={{ fontSize: 22 }}>{f.icon}</span>)}{decorations.filter(d => (quantities["decor-" + d.id] ?? 0) > 0).map(d => <span key={d.id} title={d.name} style={{ fontSize: 22 }}>{d.icon}</span>)}</div>}
            <div className={styles.price}><span>قیمت ظرف</span><b>{money(current.price)}</b></div>
            {stage >= 2 && <div className={styles.price} style={{ marginTop: 0, paddingTop: 8 }}><span>قیمت میوه‌ها</span><b>{money(fruitTotal)}</b></div>}
            {stage === 3 && <div className={styles.price} style={{ marginTop: 0, paddingTop: 8 }}><span>تزئینات</span><b>{money(decorationTotal)}</b></div>}
            <div className={styles.price} style={{ marginTop: 0, borderTop: stage >= 2 ? "1px solid #eeeae1" : "0", paddingTop: stage >= 2 ? 12 : 0 }}><span>جمع کل</span><b style={{ fontSize: 13 }}>{money(total)}</b></div>
            {stage === 1 ? <button className={styles.next} onClick={() => setStage(2)}>ادامه و انتخاب میوه‌ها <ArrowLeft size={17}/></button> : <button className={styles.next} disabled={selectedFruitCount === 0} onClick={() => setStage(3)}>ادامه و انتخاب تزئینات <ArrowLeft size={17}/></button>}
            {stage >= 2 && <button onClick={() => setStage(stage === 2 ? 1 : 2)} style={{ width: "100%", marginTop: 9, height: 40, border: "1px solid #e8e5db", borderRadius: 12, background: "#fff", color: "#45554a", fontSize: 11, fontWeight: 700 }}>{stage === 2 ? "بازگشت به انتخاب ظرف" : "بازگشت به میوه‌های پایه"} <ChevronLeft size={15}/></button>}
            <small className={styles.secure}>انتخابت تا زمان ثبت سفارش قابل تغییر است.</small>
          </aside>
        </div>
        <footer className={styles.footer}><Link href="/"><ArrowRight size={15}/> خروج از طراحی</Link><span>ساخته‌شده با سلیقه تو <span>✳</span></span></footer>
      </div>
    </main>
  );
}

const quantityButton: React.CSSProperties = {
  display: "grid", placeItems: "center", width: 30, height: 30,
  border: "1px solid #e1e6db", borderRadius: 9, background: "#fff",
  color: "#245b43", cursor: "pointer",
};
