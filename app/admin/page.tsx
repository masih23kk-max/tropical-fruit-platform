"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import { Store, ArrowLeft, RefreshCw, LogIn } from "lucide-react";
import styles from "./stores.module.css";

type StoreEntry = {
  slug: string;
  name: string;
  logoUrl: string | null;
  primaryColor: string;
  accentColor: string;
  currency: string;
  role: "STORE_OWNER" | "STORE_MANAGER" | "STORE_STAFF";
};

export default function AdminStoreSelector() {
  const [stores, setStores] = useState<StoreEntry[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");

  async function loadStores() {
    setLoading(true);
    setError("");
    try {
      const response = await fetch("/api/stores", { cache: "no-store" });
      const data = await response.json();
      if (!response.ok) {
        if (response.status === 401) {
          setError("برای ورود به پنل، ابتدا وارد حساب کاربری شوید.");
        } else {
          setError(data.error || "دریافت فهرست فروشگاه‌ها ناموفق بود.");
        }
        setStores([]);
        return;
      }
      setStores(data.stores ?? []);
    } catch {
      setError("ارتباط با سرور برقرار نشد. دوباره تلاش کنید.");
    } finally {
      setLoading(false);
    }
  }

  useEffect(() => { void loadStores(); }, []);

  const roleLabel: Record<StoreEntry["role"], string> = {
    STORE_OWNER: "مالک فروشگاه",
    STORE_MANAGER: "مدیر فروشگاه",
    STORE_STAFF: "کارمند فروشگاه",
  };

  return (
    <main className={styles.page} dir="rtl">
      <div className={styles.shell}>
        <Link href="/" className={styles.brand}><span>✳</span><b>Tropical Modern<small>پنل مدیریت فروشگاه‌ها</small></b></Link>
        <header className={styles.heading}>
          <span className={styles.eyebrow}>فضای مدیریت</span>
          <h1>فروشگاه موردنظرت را انتخاب کن</h1>
          <p>فقط فروشگاه‌هایی نمایش داده می‌شوند که عضویت فعال و مجوز دسترسی به آن‌ها را داری.</p>
        </header>

        {loading ? (
          <div className={styles.state}>در حال دریافت فروشگاه‌های شما…</div>
        ) : error ? (
          <div className={styles.state}>
            <p>{error}</p>
            {error.includes("وارد حساب") ? (
              <Link className={styles.primary} href="/login"><LogIn size={17}/> ورود به حساب</Link>
            ) : (
              <button className={styles.secondary} onClick={() => void loadStores()}><RefreshCw size={16}/> تلاش دوباره</button>
            )}
          </div>
        ) : stores.length === 0 ? (
          <div className={styles.state}>
            <Store size={32}/>
            <b>هنوز فروشگاه فعالی به حساب شما متصل نیست.</b>
            <p>پس از ایجاد فروشگاه یا دریافت دعوت‌نامه معتبر، فروشگاه در این قسمت نمایش داده می‌شود.</p>
          </div>
        ) : (
          <div className={styles.grid}>
            {stores.map(store => (
              <Link key={store.slug} href={`/s/${encodeURIComponent(store.slug)}/admin`} className={styles.storeCard}>
                <span className={styles.storeLogo} style={{ backgroundColor: store.primaryColor }}>
                  {store.logoUrl ? <img src={store.logoUrl} alt="" /> : <Store size={24}/>}
                </span>
                <span className={styles.storeInfo}>
                  <b>{store.name}</b>
                  <small>{roleLabel[store.role]}</small>
                </span>
                <ArrowLeft size={18}/>
              </Link>
            ))}
          </div>
        )}
      </div>
    </main>
  );
}
