import { notFound, redirect } from "next/navigation";
import Link from "next/link";
import { ArrowRight, Package, ClipboardList, Store } from "lucide-react";
import { getCurrentUser } from "@/lib/auth/session";
import { requireStoreRole } from "@/lib/auth/authorization";
import styles from "@/app/admin/admin.module.css";

type Props = { params: Promise<{ slug: string }> };
export const dynamic = "force-dynamic";

export default async function StoreAdminPage({ params }: Props) {
  const { slug } = await params;
  const user = await getCurrentUser();
  if (!user) redirect("/login");

  const access = await requireStoreRole(slug, ["STORE_OWNER", "STORE_MANAGER"]);
  if (!access.ok) {
    if (access.status === 404) notFound();
    if (access.status === 401) redirect("/login");
    return <main className={styles.admin}><section className={styles.main}><div className={styles.content}><h1>اجازه دسترسی نداری</h1><p>برای مدیریت این فروشگاه باید نقش مالک یا مدیر فعال داشته باشی.</p><Link href="/admin">بازگشت به انتخاب فروشگاه</Link></div></section></main>;
  }

  return (
    <main className={styles.admin}>
      <section className={styles.main} style={{ minHeight: "100vh" }}>
        <header className={styles.topbar}>
          <div><small>پنل مدیریت فروشگاه</small><h1>{access.store.storeName}</h1></div>
          <Link href="/admin" style={{ display: "flex", alignItems: "center", gap: 8, color: "#245b43", fontSize: 12 }}><ArrowRight size={16}/> انتخاب فروشگاه دیگر</Link>
        </header>
        <div className={styles.content}>
          <div className={styles.welcome}>
            <div><span>خوش آمدی، {user.displayName || "مدیر"}</span><h2>مدیریت {access.store.storeName}</h2><p>فروشگاه فعال و عضویت مدیریتی شما در سرور تأیید شد.</p></div>
          </div>
          <div className={styles.stats} style={{ gridTemplateColumns: "repeat(auto-fit,minmax(240px,1fr))" }}>
            <article><span className={styles.statIcon + " " + styles.sGreen}><ClipboardList/></span><small>مدیریت سفارش‌ها</small><b>سفارش‌های فروشگاه</b><Link href={"/s/" + encodeURIComponent(slug) + "/admin/orders"}>باز کردن بخش سفارش‌ها ←</Link></article>
            <article><span className={styles.statIcon + " " + styles.sOrange}><Package/></span><small>مدیریت کاتالوگ</small><b>محصولات و میوه‌ها</b><Link href={"/s/" + encodeURIComponent(slug) + "/admin/catalog"}>باز کردن کاتالوگ ←</Link></article>
          </div>
          <p className={styles.note}><Store size={16}/> این صفحه از اطلاعات فروشگاه و نقش عضویت تأییدشده در پایگاه داده استفاده می‌کند؛ آمار نمایشی قدیمی در این صفحه حذف شده است.</p>
        </div>
      </section>
    </main>
  );
}
