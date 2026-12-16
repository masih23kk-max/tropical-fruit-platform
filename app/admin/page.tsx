"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import { Store, ArrowLeft, RefreshCw, LogIn } from "lucide-react";
import styles from "./admin.module.css";

type StoreEntry = {
  slug: string;
  name: string;
  logoUrl: string | null;
  primaryColor: string;
  currency: string;
  role: "STORE_OWNER" | "STORE_MANAGER";
};

export default function AdminPage() {
  const [stores, setStores] = useState<StoreEntry[]>([]);
  const [displayName, setDisplayName] = useState("");
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");

  async function loadStores() {
    setLoading(true);
    setError("");
    try {
      const response = await fetch("/api/my/stores", { cache: "no-store" });
      if (response.status === 401) {
        window.location.assign("/login");
        return;
      }
      const data = await response.json();
      if (!response.ok) throw new Error(data.error || "دریافت فروشگاه‌ها ناموفق بود.");
      setStores(data.stores);
      setDisplayName(data.user?.displayName || "");
    } catch (err) {
      setError(err instanceof Error ? err.message : "خطای نامشخص در دریافت اطلاعات.");
    } finally {
      setLoading(false);
    }
  }

  useEffect(() => { void loadStores(); }, []);

  return (
    <main className={styles.admin}>
      <section className={styles.main} style={{ minHeight: "100vh" }}>
        <header className={styles.topbar}>
          <div><small>مدیریت کسب‌وکار</small><h1>سلام{displayName ? "، " + displayName : ""} 👋</h1></div>
        </header>
        <div className={styles.content}>
          <div className={styles.welcome}>
            <div><span>پنل مدیریت</span><h2>فروشگاه موردنظرت را انتخاب کن</h2><p>فقط فروشگاه‌هایی نمایش داده می‌شوند که عضویت فعال مدیریتی در آن‌ها داری.</p></div>
            <button type="button" onClick={() => void loadStores()}><RefreshCw size={15}/> بروزرسانی</button>
          </div>
          {loading ? <section className={styles.panel}><p>در حال دریافت فروشگاه‌ها...</p></section> :
            error ? <section className={styles.panel}><p role="alert">{error}</p><button type="button" onClick={() => void loadStores()}>تلاش دوباره</button></section> :
            stores.length === 0 ? <section className={styles.panel}><Store size={28}/><h3>هنوز فروشگاه مدیریتی فعالی نداری</h3><p>پس از ساخت فروشگاه یا دریافت دسترسی مالک/مدیر، اینجا نمایش داده می‌شود.</p></section> :
            <div className={styles.stats} style={{ gridTemplateColumns: "repeat(auto-fit,minmax(240px,1fr))" }}>
              {stores.map(store => (
                <article key={store.slug} style={{ gap: 12 }}>
                  <span className={styles.statIcon + " " + styles.sGreen}><Store/></span>
                  <small>{store.role === "STORE_OWNER" ? "مالک فروشگاه" : "مدیر فروشگاه"}</small>
                  <b>{store.name}</b>
                  <span style={{ color: "#879085", fontSize: 11 }}>{store.slug}</span>
                  <Link href={"/s/" + encodeURIComponent(store.slug) + "/admin"} style={{ display: "flex", alignItems: "center", gap: 8, color: "#245b43", fontSize: 12, fontWeight: 700 }}>
                    ورود به پنل فروشگاه <ArrowLeft size={16}/>
                  </Link>
                </article>
              ))}
            </div>
          }
          <p className={styles.note}><LogIn size={16}/> دسترسی به هر پنل در سرور و بر اساس عضویت فعال همان فروشگاه دوباره بررسی می‌شود.</p>
        </div>
      </section>
    </main>
  );
}
