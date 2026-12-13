"use client";

import { useState } from "react";
import {
  ArrowLeft, ChevronLeft, Clock3, Leaf, Menu, Search, ShoppingBasket,
  Sparkles, Star, Truck, X
} from "lucide-react";

const categories = [
  { name: "ظروف میوه‌آرایی", detail: "ظرف مناسب سلیقه‌ات را انتخاب کن", icon: "🍍" },
  { name: "میوه‌های استوایی", detail: "طعم‌های تازه و رنگارنگ", icon: "🥭" },
  { name: "پک‌های آماده", detail: "انتخابی سریع برای هر جمع", icon: "🍓" },
  { name: "تزئینات خاص", detail: "جزئیات کوچک، جلوه‌ای متفاوت", icon: "🌺" },
];

const packs = [
  { name: "پک استوایی رنگین‌کمان", desc: "ترکیبی از میوه‌های تازه و خوش‌رنگ", price: "۱٬۲۸۰٬۰۰۰", tag: "محبوب", emoji: "🍉" },
  { name: "پک پذیرایی لوکس", desc: "چیدمان چشم‌نواز برای مهمانی‌ها", price: "۲٬۴۵۰٬۰۰۰", tag: "ویژه", emoji: "🍍" },
  { name: "باکس میوه عشق", desc: "یک هدیه تازه و به‌یادماندنی", price: "۱٬۷۹۰٬۰۰۰", tag: "پیشنهاد", emoji: "🍓" },
];

export default function HomePage() {
  const [menuOpen, setMenuOpen] = useState(false);
  const [activeTab, setActiveTab] = useState("همه");
  const [notice, setNotice] = useState("");

  return (
    <main className="site-shell">
      <div className="announcement">
        <Sparkles size={14} />
        <span>تازگی، زیبایی و سلیقه؛ درست همان‌طور که دوست داری</span>
      </div>

      <header className="header container">
        <button className="icon-button mobile-menu" aria-label="باز کردن منو" onClick={() => setMenuOpen(!menuOpen)}>
          {menuOpen ? <X /> : <Menu />}
        </button>
        <a className="brand" href="#" aria-label="FreshJoy صفحه اصلی">
          <span className="brand-mark">F<span>✳</span></span>
          <span><b>FreshJoy</b><small>تازه، زیبا، مخصوص تو</small></span>
        </a>
        <nav className={menuOpen ? "nav nav-open" : "nav"}>
          <a className="nav-active" href="#home" onClick={() => setMenuOpen(false)}>خانه</a>
          <a href="#design" onClick={() => setMenuOpen(false)}>طراحی میوه‌آرایی</a>
          <a href="#packs" onClick={() => setMenuOpen(false)}>پک‌های آماده</a>
          <a href="#about" onClick={() => setMenuOpen(false)}>درباره ما</a>
        </nav>
        <div className="header-actions">
          <button className="icon-button" aria-label="جستجو" onClick={() => setNotice("جستجو به‌زودی در دسترس قرار می‌گیرد.")}><Search /></button>
          <button className="basket-button" onClick={() => setNotice("سبد خرید شما هنوز خالی است.")}>
            <ShoppingBasket size={18} /><span>سبد خرید</span><i>۰</i>
          </button>
        </div>
      </header>

      {menuOpen && <button className="menu-backdrop" aria-label="بستن منو" onClick={() => setMenuOpen(false)} />}

      <section className="hero container" id="home">
        <div className="hero-copy">
          <div className="eyebrow"><span /> تجربه‌ای تازه از میوه‌آرایی</div>
          <h1>زیبایی را بچین،<br /><em>طعم تازگی را</em> زندگی کن.</h1>
          <p>میوه‌های دلخواهت را انتخاب کن، ظرف مورد علاقه‌ات را بچین و یک اثر خوشمزه و منحصربه‌فرد بساز.</p>
          <div className="hero-actions">
            <a className="button button-primary" href="#design">طراحی میوه‌آرایی <ArrowLeft size={18} /></a>
            <a className="button button-light" href="#packs">دیدن پک‌های آماده</a>
          </div>
          <div className="hero-trust">
            <span className="trust-icon"><Leaf size={17} /></span>
            <span><b>تازه و روزانه</b><small>انتخاب باکیفیت‌ترین میوه‌ها</small></span>
            <span className="trust-divider" />
            <span className="trust-icon"><Truck size={18} /></span>
            <span><b>تحویل دلخواه</b><small>در زمان و مکان انتخابی تو</small></span>
          </div>
        </div>
        <div className="hero-art" aria-label="تصویرسازی میوه‌های تازه">
          <div className="art-glow" />
          <div className="art-note note-top"><Sparkles size={15} /> تازه و طبیعی</div>
          <div className="fruit-orbit orbit-one" />
          <div className="fruit-orbit orbit-two" />
          <div className="fruit-main">🍍</div>
          <div className="fruit fruit-mango">🥭</div>
          <div className="fruit fruit-watermelon">🍉</div>
          <div className="fruit fruit-kiwi">🥝</div>
          <div className="fruit fruit-strawberry">🍓</div>
          <div className="fruit fruit-grapes">🍇</div>
          <div className="art-note note-bottom"><Star size={14} fill="currentColor" /> ساخته‌شده با سلیقه تو</div>
          <span className="leaf-deco leaf-a">✳</span><span className="leaf-deco leaf-b">❋</span>
        </div>
      </section>

      <section className="benefits container" aria-label="مزیت‌ها">
        <div><span>🌿</span><p><b>میوه‌های تازه</b><small>انتخاب روزانه و باکیفیت</small></p></div>
        <div><span>🎨</span><p><b>طراحی اختصاصی</b><small>چیدمان مطابق سلیقه تو</small></p></div>
        <div><span>🎁</span><p><b>مناسب هدیه</b><small>برای لحظه‌های خاص</small></p></div>
        <div><span>🛵</span><p><b>تحویل آسان</b><small>حضوری یا با پیک</small></p></div>
      </section>

      <section className="section container" id="design">
        <div className="section-heading">
          <div><span className="eyebrow">انتخاب با توست</span><h2>از کجا شروع کنیم؟</h2><p>هر چیزی برای ساختن یک ترکیب خوشمزه نیاز داری، همین‌جاست.</p></div>
          <a className="text-link" href="#packs">مشاهده همه <ChevronLeft size={17} /></a>
        </div>
        <div className="category-grid">
          {categories.map((item, index) => (
            <a className="category-card" href={index === 2 ? "#packs" : "#design"} key={item.name}>
              <span className="category-emoji">{item.icon}</span>
              <span className="category-text"><b>{item.name}</b><small>{item.detail}</small></span>
              <span className="round-arrow"><ArrowLeft size={16} /></span>
            </a>
          ))}
        </div>
      </section>

      <section className="packs-section" id="packs">
        <div className="container section">
          <div className="section-heading">
            <div><span className="eyebrow">انتخاب‌های دوست‌داشتنی</span><h2>پک‌های محبوب این روزها</h2><p>ترکیب‌هایی آماده برای وقت‌هایی که دلت یک انتخاب خاص می‌خواهد.</p></div>
            <a className="text-link" href="#packs">همه پک‌ها <ChevronLeft size={17} /></a>
          </div>
          <div className="filter-tabs">
            {["همه", "پذیرایی", "هدیه", "استوایی"].map((tab) => (
              <button key={tab} className={activeTab === tab ? "filter-active" : ""} onClick={() => setActiveTab(tab)}>{tab}</button>
            ))}
          </div>
          <div className="pack-grid">
            {packs.map((pack) => (
              <article className="pack-card" key={pack.name}>
                <div className="pack-image"><span className="pack-tag">{pack.tag}</span><span className="pack-fruit">{pack.emoji}</span><span className="pack-leaf">✳</span></div>
                <div className="pack-info"><h3>{pack.name}</h3><p>{pack.desc}</p><div className="pack-bottom"><b>{pack.price} <small>تومان</small></b><button aria-label={"افزودن " + pack.name} onClick={() => setNotice("این پک در نسخه نمایشی است؛ اتصال سفارش در مرحله بعد انجام می‌شود.")}>+</button></div></div>
              </article>
            ))}
          </div>
        </div>
      </section>

      <section className="custom-banner container">
        <div><span className="eyebrow">اثر هنری خودت را بساز</span><h2>یک ظرف خالی، هزاران ایده!</h2><p>میوه‌ها را انتخاب کن و چیدمان دلخواهت را قدم‌به‌قدم بساز.</p><a className="button button-primary" href="#design">شروع طراحی <ArrowLeft size={18} /></a></div>
        <div className="banner-fruits" aria-hidden="true">🍊 🍓 🥝 🍇</div>
      </section>

      <footer className="footer container" id="about">
        <a className="brand" href="#"><span className="brand-mark">F<span>✳</span></span><span><b>FreshJoy</b><small>تازه، زیبا، مخصوص تو</small></span></a>
        <p>لحظه‌هایت را با طعم تازگی زیباتر کن.</p>
        <span>© تمامی حقوق محفوظ است.</span>
      </footer>

      {notice && <div className="toast" role="status">{notice}<button onClick={() => setNotice("")} aria-label="بستن"><X size={16} /></button></div>}
    </main>
  );
}
