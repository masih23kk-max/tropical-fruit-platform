"use client";

import { FormEvent, useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { Store, UserPlus } from "lucide-react";
import styles from "../auth.module.css";

export default function RegisterPage() {
  const router = useRouter();
  const [form, setForm] = useState({ storeName:"", storeSlug:"", displayName:"", phone:"", email:"", password:"" });
  const [error, setError] = useState("");
  const [busy, setBusy] = useState(false);
  function change(key: keyof typeof form, value: string) {
    setForm(current => ({ ...current, [key]: key === "storeSlug" ? value.toLowerCase().replace(/[^a-z0-9-]/g, "") : value }));
  }
  async function submit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setBusy(true);
    setError("");
    try {
      const response = await fetch("/api/auth/register", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(form),
      });
      const data = await response.json();
      if (!response.ok) throw new Error(data.error || "ثبت‌نام ناموفق بود.");
      router.replace("/admin");
      router.refresh();
    } catch (err) {
      setError(err instanceof Error ? err.message : "خطای نامشخص");
    } finally {
      setBusy(false);
    }
  }

  return <main className={styles.page}><section className={styles.card}>
    <div className={styles.brand}>✳ <b>Tropical Modern</b></div>
    <h1>ساخت حساب و فروشگاه</h1>
    <p>با ثبت‌نام، اولین فروشگاهت ایجاد می‌شود و نقش مالک به تو اختصاص می‌یابد.</p>
    <form onSubmit={submit}>
      <label>نام فروشگاه<input value={form.storeName} onChange={e=>change("storeName",e.target.value)} required minLength={2} maxLength={100}/></label>
      <label>شناسه انگلیسی فروشگاه<input dir="ltr" value={form.storeSlug} onChange={e=>change("storeSlug",e.target.value)} required minLength={3} maxLength={80} pattern="[a-z0-9](?:[a-z0-9-]{1,78}[a-z0-9])?" placeholder="my-fruit-store"/></label>
      <label>نام مدیر<input value={form.displayName} onChange={e=>change("displayName",e.target.value)} required minLength={2} maxLength={100}/></label>
      <label>شماره موبایل<input dir="ltr" type="tel" value={form.phone} onChange={e=>change("phone",e.target.value)} placeholder="+989123456789"/></label>
      <label>ایمیل (اختیاری)<input dir="ltr" type="email" value={form.email} onChange={e=>change("email",e.target.value)}/></label>
      <label>رمز عبور (حداقل ۱۲ نویسه)<input type="password" autoComplete="new-password" value={form.password} onChange={e=>change("password",e.target.value)} required minLength={12} maxLength={128}/></label>
      {error && <div className={styles.error} role="alert">{error}</div>}
      <button disabled={busy}>{busy ? "در حال ساخت حساب..." : <><UserPlus size={17}/> ساخت حساب و فروشگاه</>}</button>
    </form>
    <div className={styles.footer}>قبلاً ثبت‌نام کرده‌ای؟ <Link href="/login">ورود به حساب</Link></div>
    <Link className={styles.home} href="/">بازگشت به صفحه اصلی</Link>
  </section></main>;
}
