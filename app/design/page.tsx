"use client";

import Link from "next/link";
import { useState } from "react";
import { ArrowRight, ArrowLeft, Check, ChevronLeft, Sparkles } from "lucide-react";
import styles from "./design.module.css";

const bowls = [
  { id: "classic", name: "ظرف کلاسیک", size: "۲۰ سانتی‌متر", price: 180000, icon: "🥣", note: "مناسب دورهمی‌های کوچک" },
  { id: "wood", name: "ظرف چوبی", size: "۳۰ سانتی‌متر", price: 320000, icon: "🪵", note: "گرم و طبیعی" },
  { id: "glass", name: "ظرف شیشه‌ای", size: "۴۰ سانتی‌متر", price: 450000, icon: "🍽️", note: "انتخابی شیک و مجلسی" },
  { id: "luxury", name: "ظرف ویژه", size: "۵۰ سانتی‌متر", price: 690000, icon: "✨", note: "برای چیدمان‌های باشکوه" },
];

export default function DesignPage() {
  const [selected, setSelected] = useState("wood");
  const [size, setSize] = useState("۳۰");
  const current = bowls.find((b) => b.id === selected)!;

  return (
    <main className={styles.page}>
      <header className={styles.header}>
        <Link href="/" className={styles.brand}><span>F✳</span><b>FreshJoy</b></Link>
        <Link href="/" className={styles.back}><ArrowRight size={17}/> بازگشت به خانه</Link>
      </header>
      <div className={styles.progress}><span style={{width:"12.5%"}}/></div>
      <div className={styles.wrap}>
        <div className={styles.intro}>
          <span className={styles.eyebrow}><Sparkles size={15}/> طراحی اختصاصی تو</span>
          <h1>اول ظرفی انتخاب کن<br/><em>که قصه‌ات را در آن بچینیم.</em></h1>
          <p>ظرف و اندازه مناسب را انتخاب کن. در قدم‌های بعدی میوه‌ها و تزئینات دلخواهت را اضافه می‌کنیم.</p>
        </div>
        <div className={styles.step}><span>۰۱</span><div><b>انتخاب ظرف و اندازه</b><small>مرحله ۱ از ۸</small></div></div>
        <div className={styles.layout}>
          <section className={styles.options}>
            <div className={styles.sectionTitle}><h2>ظرف مورد علاقه‌ات</h2><span>۴ انتخاب</span></div>
            <div className={styles.grid}>
              {bowls.map((b) => <button key={b.id} onClick={() => setSelected(b.id)} className={selected === b.id ? styles.cardActive : styles.card}>
                <span className={styles.check}>{selected === b.id && <Check size={14}/>}</span>
                <span className={styles.bowl}>{b.icon}</span><b>{b.name}</b><small>{b.note}</small><strong>{b.price.toLocaleString("fa-IR")} تومان</strong>
              </button>)}
            </div>
            <div className={styles.sectionTitle}><h2>اندازه ظرف</h2><span>قابل تغییر</span></div>
            <div className={styles.sizes}>{["۲۰","۳۰","۴۰","۵۰"].map((s) => <button key={s} onClick={() => setSize(s)} className={size === s ? styles.sizeActive : styles.size}>{s}<small>سانتی‌متر</small></button>)}</div>
            <div className={styles.tip}><Sparkles size={17}/><span>نگران مقدار میوه نباش؛ ظرفیت مناسب ظرف در مراحل بعد به تو نمایش داده می‌شود.</span></div>
          </section>
          <aside className={styles.preview}>
            <span className={styles.previewLabel}>پیش‌نمایش انتخاب تو</span>
            <div className={styles.previewBowl}>{current.icon}</div>
            <h3>{current.name}</h3><p>{size} سانتی‌متر</p>
            <div className={styles.price}><span>قیمت ظرف</span><b>{current.price.toLocaleString("fa-IR")} تومان</b></div>
            <button className={styles.next} onClick={() => alert("مرحله انتخاب میوه‌های پایه در گام بعدی فعال می‌شود.")}>ادامه و انتخاب میوه‌ها <ArrowLeft size={17}/></button>
            <small className={styles.secure}>انتخابت تا زمان ثبت سفارش قابل تغییر است.</small>
          </aside>
        </div>
        <footer className={styles.footer}><Link href="/"><ArrowRight size={15}/> خروج از طراحی</Link><span>ساخته‌شده با سلیقه تو <span>✳</span></span></footer>
      </div>
    </main>
  );
}
