"use client";

import Link from "next/link";
import { useState } from "react";
import { Bell, ChevronDown, ClipboardList, LayoutDashboard, Package, Settings, Users, TrendingUp, Clock3, CheckCircle2, ChefHat, Menu } from "lucide-react";
import styles from "./admin.module.css";

const orders = [
  {id:"FJ-2048",name:"نگار محمدی",detail:"ظرف چوبی · پک استوایی",amount:"۱٬۸۵۰٬۰۰۰",status:"در حال آماده‌سازی",tone:"orange",time:"۵ دقیقه پیش"},
  {id:"FJ-2047",name:"آرمان رضایی",detail:"پک پذیرایی لوکس",amount:"۲٬۴۵۰٬۰۰۰",status:"آماده تحویل",tone:"green",time:"۱۸ دقیقه پیش"},
  {id:"FJ-2046",name:"سارا احمدی",detail:"میوه‌آرایی اختصاصی",amount:"۳٬۱۲۰٬۰۰۰",status:"سفارش جدید",tone:"blue",time:"۲۶ دقیقه پیش"},
  {id:"FJ-2045",name:"مریم کریمی",detail:"باکس میوه عشق",amount:"۱٬۷۹۰٬۰۰۰",status:"تحویل‌شده",tone:"gray",time:"۱ ساعت پیش"},
];

const nav = [{label:"داشبورد",icon:LayoutDashboard},{label:"سفارش‌ها",icon:ClipboardList},{label:"محصولات و میوه‌ها",icon:Package},{label:"مشتریان",icon:Users},{label:"تنظیمات فروشگاه",icon:Settings}];

export default function AdminPage(){
 const [active,setActive]=useState("داشبورد");
 const [mobile,setMobile]=useState(false);
 return <main className={styles.admin}>
  <aside className={mobile?styles.sidebar+" "+styles.sidebarOpen:styles.sidebar}>
   <Link href="/" className={styles.logo}><span>F✳</span><b>FreshJoy<small>پنل مدیریت فروشگاه</small></b></Link>
   <div className={styles.store}><span className={styles.storeIcon}>🍍</span><span><b>فروشگاه FreshJoy</b><small>پلن حرفه‌ای</small></span><ChevronDown size={15}/></div>
   <small className={styles.navCaption}>مدیریت فروشگاه</small>
   <nav>{nav.map(item=>item.label==="سفارش‌ها"?<Link key={item.label} href="/admin/orders" className={styles.navItem}><item.icon size={18}/>{item.label}<i>۴</i></Link>:item.label==="محصولات و میوه‌ها"?<Link key={item.label} href="/admin/catalog" className={styles.navItem}><item.icon size={18}/>{item.label}</Link>:<button key={item.label} onClick={()=>setActive(item.label)} className={active===item.label?styles.navActive:styles.navItem}><item.icon size={18}/>{item.label}</button>)}</nav>
   <div className={styles.sideBottom}><span>✳</span><b>همیشه تازه، همیشه خاص</b><small>نسخه نمایشی پنل فروشگاه</small></div>
  </aside>
  <section className={styles.main}>
   <header className={styles.topbar}><button className={styles.mobileToggle} onClick={()=>setMobile(!mobile)}><Menu/></button><div><small>یکشنبه، ۲۲ آذر ۱۴۰۵</small><h1>سلام، مدیر فروشگاه 👋</h1></div><div className={styles.topActions}><button><Bell size={18}/><i/></button><span className={styles.avatar}>م</span></div></header>
   <div className={styles.content}>
    <div className={styles.welcome}><div><span>نمای کلی فروشگاه</span><h2>امروز فروشگاهت چطور پیش می‌ره؟</h2><p>اینجا می‌تونی وضعیت سفارش‌ها و عملکرد فروشگاهت رو ببینی.</p></div><Link href="/">مشاهده فروشگاه <TrendingUp size={16}/></Link></div>
    <div className={styles.stats}>
     <article><span className={styles.statIcon+" "+styles.sGreen}><ClipboardList/></span><small>سفارش‌های امروز</small><b>۴۸</b><em>↑ ۱۲٪ نسبت به دیروز</em></article>
     <article><span className={styles.statIcon+" "+styles.sOrange}><TrendingUp/></span><small>فروش امروز</small><b>۲۸٬۴۵۰٬۰۰۰ <i>تومان</i></b><em>↑ ۸٪ نسبت به دیروز</em></article>
     <article><span className={styles.statIcon+" "+styles.sBlue}><Clock3/></span><small>در انتظار آماده‌سازی</small><b>۱۲</b><em>۴ سفارش جدید</em></article>
     <article><span className={styles.statIcon+" "+styles.sCoral}><CheckCircle2/></span><small>تحویل موفق</small><b>۳۲</b><em>امروز</em></article>
    </div>
    <div className={styles.panels}>
     <section className={styles.panel}><div className={styles.panelHead}><div><h3>فروش هفتگی</h3><small>مجموع فروش در ۷ روز گذشته</small></div><button>این هفته <ChevronDown size={14}/></button></div><div className={styles.chart}><div className={styles.chartLabels}><span>۳۰ م</span><span>۲۰ م</span><span>۱۰ م</span><span>۰</span></div><div className={styles.bars}>{[48,72,57,88,64,100,78].map((v,i)=><div key={i}><span style={{height:v+"%"}}/><small>{["ش","ی","د","س","چ","پ","ج"][i]}</small></div>)}</div></div></section>
     <section className={styles.panel}><div className={styles.panelHead}><div><h3>وضعیت سفارش‌ها</h3><small>تقسیم سفارش‌های امروز</small></div></div><div className={styles.donutWrap}><div className={styles.donut}><b>۴۸</b><small>سفارش</small></div><div className={styles.legend}><span><i className={styles.lGreen}/>تحویل‌شده <b>۳۲</b></span><span><i className={styles.lOrange}/>در حال آماده‌سازی <b>۱۲</b></span><span><i className={styles.lBlue}/>سفارش جدید <b>۴</b></span></div></div></section>
    </div>
    <section className={styles.panel+" "+styles.orders}><div className={styles.panelHead}><div><h3>آخرین سفارش‌ها</h3><small>جدیدترین سفارش‌های ثبت‌شده در فروشگاه</small></div><Link href="/admin/orders" className={styles.viewAll}>مشاهده همه <ChevronDown size={14}/></Link></div><div className={styles.tableWrap}><table><thead><tr><th>کد سفارش</th><th>مشتری</th><th>جزئیات</th><th>مبلغ</th><th>وضعیت</th><th>زمان</th></tr></thead><tbody>{orders.map(o=><tr key={o.id}><td><b>{o.id}</b></td><td>{o.name}</td><td>{o.detail}</td><td>{o.amount} تومان</td><td><span className={styles[o.tone]}>{o.status}</span></td><td>{o.time}</td></tr>)}</tbody></table></div></section>
    <div className={styles.note}><ChefHat size={18}/><span>این داشبورد در حال حاضر با داده‌های نمونه نمایش داده می‌شود؛ اتصال به سفارش‌ها و فروش واقعی در مرحله پیاده‌سازی بک‌اند انجام خواهد شد.</span></div>
   </div>
  </section>
 </main>
}
