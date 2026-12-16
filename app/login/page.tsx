"use client";

import { FormEvent, useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { LockKeyhole, LogIn } from "lucide-react";
import styles from "../auth.module.css";

export default function LoginPage() {
  const router = useRouter();
  const [identifier, setIdentifier] = useState("");
  const [password, setPassword] = useState("");
  const [error, setError] = useState("");
  const [busy, setBusy] = useState(false);

  async function submit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setBusy(true);
    setError("");
    try {
      const response = await fetch("/api/auth/login", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ identifier, password }),
      });
      const data = await response.json();
      if (!response.ok) throw new Error(data.error || "ورود ناموفق بود.");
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
    <h1>ورود به حساب کاربری</h1>
    <p>برای مدیریت فروشگاهت وارد شو.</p>
    <form onSubmit={submit}>
      <label>شماره موبایل یا ایمیل<input autoComplete="username" value={identifier} onChange={e=>setIdentifier(e.target.value)} required maxLength={254} /></label>
      <label>رمز عبور<input type="password" autoComplete="current-password" value={password} onChange={e=>setPassword(e.target.value)} required maxLength={128}/></label>
      {error && <div className={styles.error} role="alert">{error}</div>}
      <button disabled={busy}>{busy ? "در حال ورود..." : <><LogIn size={17}/> ورود امن</>}</button>
    </form>
    <div className={styles.footer}>هنوز حساب نداری؟ <Link href="/register">ساخت فروشگاه و حساب جدید</Link></div>
    <Link className={styles.home} href="/">بازگشت به صفحه اصلی</Link>
  </section></main>;
}
