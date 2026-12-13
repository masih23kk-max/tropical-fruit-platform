"use client";

import { useMemo, useState } from "react";
import Link from "next/link";
import {
  ArrowRight, Search, SlidersHorizontal, ChevronDown, Clock3,
  CheckCircle2, PackageCheck, ChefHat, Truck, X, Phone, MapPin
} from "lucide-react";
import styles from "./orders.module.css";

type Status = "جدید" | "تأییدشده" | "در حال آماده‌سازی" | "آماده تحویل" | "تحویل‌شده" | "لغوشده";
type Order = {
  id: string; customer: string; phone: string; items: string; total: number;
  status: Status; payment: string; delivery: string; time: string; address: string;
};

const initialOrders: Order[] = [
  { id:"FJ-2048", customer:"نگار محمدی", phone:"۰۹۱۲۱۲۳۴۵۶۷", items:"ظرف چوبی ۳۰ سانتی، انبه، کیوی، توت‌فرنگی", total:1850000, status:"در حال آماده‌سازی", payment:"پرداخت آنلاین", delivery:"پیک فروشگاه", time:"امروز، ۱۴:۳۵", address:"تهران، خیابان نمونه، پلاک ۱۲" },
  { id:"FJ-2047", customer:"آرمان رضایی", phone:"۰۹۱۲۲۲۲۲۲۲۲", items:"پک پذیرایی لوکس", total:2450000, status:"آماده تحویل", payment:"پرداخت در محل", delivery:"دریافت حضوری", time:"امروز، ۱۴:۱۷", address:"دریافت از فروشگاه" },
  { id:"FJ-2046", customer:"سارا احمدی", phone:"۰۹۳۵۱۲۳۴۵۶۷", items:"میوه‌آرایی اختصاصی، ظرف شیشه‌ای", total:3120000, status:"جدید", payment:"در انتظار پرداخت", delivery:"زمان‌بندی‌شده", time:"امروز، ۱۴:۰۹", address:"تهران، میدان نمونه، کوچه ۳" },
  { id:"FJ-2045", customer:"مریم کریمی", phone:"۰۹۱۰۹۸۷۶۵۴۳", items:"باکس میوه عشق", total:1790000, status:"تحویل‌شده", payment:"پرداخت آنلاین", delivery:"پیک فروشگاه", time:"امروز، ۱۳:۲۲", address:"تهران، خیابان بهار" },
  { id:"FJ-2044", customer:"پارسا حیدری", phone:"۰۹۱۹۸۸۸۸۸۸۸", items:"ظرف کلاسیک، آناناس و انگور", total:960000, status:"تأییدشده", payment:"پرداخت آنلاین", delivery:"دریافت حضوری", time:"امروز، ۱۲:۵۸", address:"دریافت از فروشگاه" },
  { id:"FJ-2043", customer:"الهام موسوی", phone:"۰۹۳۶۷۷۷۷۷۷۷", items:"پک استوایی رنگین‌کمان", total:1280000, status:"لغوشده", payment:"بازپرداخت نشده", delivery:"پیک فروشگاه", time:"امروز، ۱۲:۱۰", address:"تهران، خیابان ولیعصر" }
];

const statuses: Status[] = ["جدید","تأییدشده","در حال آماده‌سازی","آماده تحویل","تحویل‌شده","لغوشده"];
const money = (n:number) => n.toLocaleString("fa-IR") + " تومان";
const tone: Record<Status,string> = {
  "جدید":"new", "تأییدشده":"confirmed", "در حال آماده‌سازی":"preparing",
  "آماده تحویل":"ready", "تحویل‌شده":"done", "لغوشده":"cancelled"
};

export default function OrdersPage() {
  const [orders,setOrders] = useState(initialOrders);
  const [filter,setFilter] = useState("همه");
  const [search,setSearch] = useState("");
  const [selected,setSelected] = useState<Order|null>(null);
  const [message,setMessage] = useState("");

  const visible = useMemo(() => orders.filter(o => {
    const matchesFilter = filter === "همه" || o.status === filter;
    const q = search.trim();
    const matchesSearch = !q || [o.id,o.customer,o.phone,o.items].some(v => v.includes(q));
    return matchesFilter && matchesSearch;
  }),[orders,filter,search]);

  function updateStatus(id:string,status:Status) {
    setOrders(current => current.map(o => o.id === id ? {...o,status} : o));
    setSelected(current => current && current.id === id ? {...current,status} : current);
    setMessage("وضعیت سفارش در پیش‌نمایش به‌روزرسانی شد.");
  }

  return <main className={styles.page}>
    <header className={styles.top}>
      <Link href="/admin" className={styles.back}><ArrowRight size={17}/> بازگشت به داشبورد</Link>
      <span className={styles.store}>🍍 فروشگاه FreshJoy</span>
    </header>
    <div className={styles.wrap}>
      <div className={styles.heading}>
        <div><span className={styles.eyebrow}>مدیریت فروشگاه</span><h1>مدیریت سفارش‌ها</h1><p>سفارش‌ها را بررسی کن و وضعیت آماده‌سازی و تحویل را به‌روز نگه دار.</p></div>
        <div className={styles.count}><b>{orders.length.toLocaleString("fa-IR")}</b><span>سفارش نمونه</span></div>
      </div>
      <div className={styles.metrics}>
        <div><span className={styles.metricIcon}>✦</span><small>سفارش جدید</small><b>{orders.filter(o=>o.status==="جدید").length.toLocaleString("fa-IR")}</b></div>
        <div><span className={styles.metricIcon}>◷</span><small>در حال آماده‌سازی</small><b>{orders.filter(o=>o.status==="در حال آماده‌سازی").length.toLocaleString("fa-IR")}</b></div>
        <div><span className={styles.metricIcon}>✓</span><small>آماده تحویل</small><b>{orders.filter(o=>o.status==="آماده تحویل").length.toLocaleString("fa-IR")}</b></div>
        <div><span className={styles.metricIcon}>₮</span><small>جمع مبلغ نمایشی</small><b>{money(orders.reduce((sum,o)=>sum+o.total,0))}</b></div>
      </div>
      <section className={styles.panel}>
        <div className={styles.toolbar}>
          <div className={styles.search}><Search size={17}/><input value={search} onChange={e=>setSearch(e.target.value)} placeholder="جست‌وجو بر اساس کد، نام یا شماره مشتری..."/></div>
          <button className={styles.filterButton}><SlidersHorizontal size={15}/> فیلتر وضعیت <ChevronDown size={14}/></button>
        </div>
        <div className={styles.tabs}>
          {["همه",...statuses].map(s=><button key={s} onClick={()=>setFilter(s)} className={filter===s?styles.tabActive:styles.tab}>{s}<span>{s==="همه"?orders.length:orders.filter(o=>o.status===s).length}</span></button>)}
        </div>
        <div className={styles.tableWrap}>
          <table><thead><tr><th>کد سفارش</th><th>مشتری</th><th>اقلام سفارش</th><th>مبلغ کل</th><th>وضعیت</th><th>زمان ثبت</th><th></th></tr></thead>
          <tbody>{visible.map(o=><tr key={o.id}>
            <td><b className={styles.orderId}>{o.id}</b></td><td><b>{o.customer}</b><small>{o.phone}</small></td>
            <td className={styles.items}>{o.items}</td><td className={styles.amount}>{money(o.total)}</td>
            <td><span className={styles[tone[o.status]]}>{o.status}</span></td><td>{o.time}</td>
            <td><button className={styles.detailButton} onClick={()=>setSelected(o)}>جزئیات</button></td>
          </tr>)}</tbody></table>
          {visible.length===0&&<div className={styles.empty}>سفارشی با این مشخصات پیدا نشد.</div>}
        </div>
      </section>
      <p className={styles.disclaimer}><Clock3 size={15}/> این صفحه در حال حاضر با داده‌های نمونه و وضعیت‌های محلی کار می‌کند؛ برای عملیات واقعی باید به API، دیتابیس و کنترل دسترسی متصل شود.</p>
    </div>

    {selected&&<div className={styles.overlay} onClick={()=>setSelected(null)}>
      <section className={styles.drawer} onClick={e=>e.stopPropagation()}>
        <div className={styles.drawerHead}><div><small>جزئیات سفارش</small><h2>{selected.id}</h2></div><button onClick={()=>setSelected(null)}><X/></button></div>
        <div className={styles.customer}><span className={styles.customerAvatar}>{selected.customer.slice(0,1)}</span><div><b>{selected.customer}</b><small><Phone size={12}/> {selected.phone}</small></div></div>
        <div className={styles.detailLine}><span>اقلام سفارش</span><b>{selected.items}</b></div>
        <div className={styles.detailLine}><span>مبلغ نهایی</span><b className={styles.amount}>{money(selected.total)}</b></div>
        <div className={styles.detailLine}><span>پرداخت</span><b>{selected.payment}</b></div>
        <div className={styles.detailLine}><span>روش تحویل</span><b>{selected.delivery}</b></div>
        <div className={styles.address}><MapPin size={15}/>{selected.address}</div>
        <label className={styles.statusLabel}>به‌روزرسانی وضعیت سفارش</label>
        <select value={selected.status} onChange={e=>updateStatus(selected.id,e.target.value as Status)}>{statuses.map(s=><option key={s}>{s}</option>)}</select>
        <div className={styles.flow}>
          <span><CheckCircle2 size={16}/> ثبت سفارش</span><span><ChefHat size={16}/> آماده‌سازی</span><span><PackageCheck size={16}/> آماده تحویل</span><span><Truck size={16}/> تحویل</span>
        </div>
        <button className={styles.closeDrawer} onClick={()=>setSelected(null)}>بستن جزئیات</button>
      </section>
    </div>}
    {message&&<div className={styles.toast}>{message}<button onClick={()=>setMessage("")}><X size={14}/></button></div>}
  </main>;
}
