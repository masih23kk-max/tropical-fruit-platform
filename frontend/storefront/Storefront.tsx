"use client";

import { useEffect, useState } from "react";
import "./storefront.css";
import { StorefrontState, OrderStatus } from "./types";

const DEFAULT_SLUG = "main";
const categories = [
  { title: "ظرف‌های خاص", description: "انتخاب ظرف مناسب برای میوه‌آرایی", image: "🪵", key: "vessel" },
  { title: "میوه‌های تازه", description: "ترکیبی از رنگ، طعم و تازگی", image: "🍓", key: "fruit" },
  { title: "چیدمان‌های هنری", description: "از سبک کلاسیک تا طراحی مدرن", image: "🌺", key: "style" },
];

export default function Storefront() {
  const [slug, setSlug] = useState(DEFAULT_SLUG);
  const [store, setStore] = useState<StorefrontState | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const [orderCode, setOrderCode] = useState("");
  const [orderStatus, setOrderStatus] = useState<OrderStatus | null>(null);
  const [tracking, setTracking] = useState(false);

  useEffect(() => {
    const match = window.location.pathname.match(/^\/s\/([a-z0-9-]+)/);
    if (match) setSlug(match[1]);
  }, []);

  useEffect(() => {
    let alive = true;
    async function loadStore() {
      setLoading(true);
      setError("");
      try {
        const response = await fetch(`/s/${slug}/api/state`, { cache: "no-store" });
        if (!response.ok) throw new Error("فروشگاه در دسترس نیست.");
        const data: StorefrontState = await response.json();
        if (alive) setStore(data);
      } catch {
        if (alive) setError("ارتباط با فروشگاه برقرار نشد. دوباره تلاش کنید.");
      } finally {
        if (alive) setLoading(false);
      }
    }
    loadStore();
    return () => { alive = false; };
  }, [slug]);

  async function trackOrder() {
    const code = orderCode.trim().toUpperCase();
    if (!code) { setError("کد سفارش را وارد کنید."); return; }
    setTracking(true); setError(""); setOrderStatus(null);
    try {
      const response = await fetch(`/s/${slug}/api/status?c=${encodeURIComponent(code)}`, { cache: "no-store" });
      if (!response.ok) throw new Error("پیگیری سفارش ناموفق بود.");
      const data: OrderStatus = await response.json();
      if (!data.st) setError("سفارشی با این کد پیدا نشد.");
      else setOrderStatus(data);
    } catch {
      setError("خطا در پیگیری سفارش.");
    } finally { setTracking(false); }
  }

  function goToDesigner() { window.location.href = `/s/${slug}/design`; }

  if (loading) return <main className="tm-loading" dir="rtl"><div className="tm-loader">🍍</div><p>در حال آماده‌سازی فروشگاه...</p></main>;

  return (
    <main className="tm-storefront" dir="rtl">
      <header className="tm-header">
        <a href={`/s/${slug}/`} className="tm-brand">
          <span className="tm-brand-icon">🍍</span><span><strong>{store?.name || "Tropical Modern"}</strong><small>هنر میوه‌آرایی</small></span>
        </a>
        <nav className="tm-nav"><a href="#home">خانه</a><a href="#categories">دسته‌بندی‌ها</a><a href="#tracking">پیگیری سفارش</a></nav>
        <button className="tm-header-button" onClick={goToDesigner}>طراحی سفارش</button>
      </header>

      {error && <div className="tm-error" role="alert">{error}</div>}

      <section className="tm-hero" id="home">
        <div className="tm-hero-content">
          <span className="tm-eyebrow">✦ تجربه‌ای متفاوت از میوه‌آرایی</span>
          <h1>هنر را بچشید،<br/><span>طراوت را هدیه دهید.</span></h1>
          <p>ترکیب رنگ‌های طبیعت با طراحی خلاقانه؛ میوه‌آرایی دلخواهت را خودت بساز.</p>
          <button className="tm-primary-button" onClick={goToDesigner}>شروع طراحی میوه‌آرایی <span>←</span></button>
          <div className="tm-hero-features"><span>🍓 میوه‌های تازه</span><span>🎨 طراحی اختصاصی</span><span>🎁 مناسب هدیه</span></div>
        </div>
        <div className="tm-hero-art">
          <div className="tm-art-glow"/>
          <div className="tm-fruit-bowl">
            <span className="tm-fruit fruit-1">🍓</span><span className="tm-fruit fruit-2">🍊</span><span className="tm-fruit fruit-3">🥝</span><span className="tm-fruit fruit-4">🍇</span><span className="tm-fruit fruit-5">🍍</span><span className="tm-fruit fruit-6">🍓</span><span className="tm-fruit fruit-7">🍊</span><span className="tm-fruit fruit-8">🍃</span>
          </div>
          <div className="tm-bowl-base"/>
          <div className="tm-art-caption"><span>دست‌ساز و اختصاصی</span><strong>Fresh · Elegant · Unique</strong></div>
        </div>
      </section>

      <section className="tm-benefits">
        <div><span>🌿</span><strong>تازگی روز</strong><small>انتخاب میوه‌های تازه</small></div>
        <div><span>🎨</span><strong>طراحی شخصی</strong><small>ساخت چیدمان دلخواه</small></div>
        <div><span>🎁</span><strong>هدیه متفاوت</strong><small>مناسب جشن و مناسبت‌ها</small></div>
        <div><span>🚚</span><strong>تحویل زمان‌بندی‌شده</strong><small>انتخاب زمان تحویل</small></div>
      </section>

      <section className="tm-categories" id="categories">
        <div className="tm-section-heading"><span className="tm-eyebrow">از ایده تا زیبایی</span><h2>دنیای میوه‌آرایی</h2><p>هر انتخاب، بخشی از اثر هنری توست.</p></div>
        <div className="tm-category-grid">
          {categories.map((category, index) => <article className="tm-category-card" key={category.key} style={{ animationDelay: `${index * 120}ms` }}>
            <div className="tm-category-icon">{category.image}</div><h3>{category.title}</h3><p>{category.description}</p><button onClick={goToDesigner}>انتخاب و طراحی <span>←</span></button>
          </article>)}
        </div>
      </section>

      <section className="tm-designer-banner">
        <div><span className="tm-eyebrow">تجربه طراحی تعاملی</span><h2>میوه‌آرایی خودت را بساز</h2><p>ظرف، میوه، سبک چیدمان و تزئینات را انتخاب کن؛ قیمت سفارش تو لحظه‌ای محاسبه می‌شود.</p><button className="tm-primary-button" onClick={goToDesigner}>ورود به طراح <span>←</span></button></div>
        <div className="tm-banner-art"><span>🍓</span><span>🍍</span><span>🥝</span><span>🍊</span></div>
      </section>

      <section className="tm-tracking" id="tracking">
        <div className="tm-section-heading"><span className="tm-eyebrow">سفارش تو کجاست؟</span><h2>پیگیری سفارش</h2><p>کد سفارش خود را وارد کن تا وضعیت آن را ببینی.</p></div>
        <div className="tm-tracking-box"><input value={orderCode} onChange={(e) => setOrderCode(e.target.value)} placeholder="مثلاً TM-123456" aria-label="کد سفارش"/><button onClick={trackOrder} disabled={tracking}>{tracking ? "در حال بررسی..." : "پیگیری"}</button></div>
        {orderStatus?.st && <div className="tm-status-result"><span>وضعیت سفارش:</span><strong>{orderStatus.st}</strong></div>}
      </section>

      <footer className="tm-footer"><div className="tm-footer-brand"><span>🍍</span><strong>{store?.name || "Tropical Modern"}</strong></div><p>طراوت طبیعت، هنر دستان ما.</p><small>© Tropical Modern</small></footer>
    </main>
  );
}
