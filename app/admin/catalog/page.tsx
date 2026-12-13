"use client";

import { useMemo, useState } from "react";
import Link from "next/link";
import { ArrowRight, Search, Plus, SlidersHorizontal, Pencil, Eye, EyeOff, Package, Leaf, Cherry, X } from "lucide-react";
import styles from "./catalog.module.css";

type Item={id:number;name:string;category:string;unit:string;price:number;available:boolean;stock:number;emoji:string};
const seed:Item[]=[
{id:1,name:"آناناس تازه",category:"میوه پایه",unit:"هر کیلوگرم",price:285000,available:true,stock:18,emoji:"🍍"},
{id:2,name:"انبه رسیده",category:"میوه اصلی",unit:"هر کیلوگرم",price:420000,available:true,stock:12,emoji:"🥭"},
{id:3,name:"کیوی",category:"میوه اصلی",unit:"هر کیلوگرم",price:195000,available:true,stock:24,emoji:"🥝"},
{id:4,name:"توت‌فرنگی",category:"میوه تزئینی",unit:"هر کیلوگرم",price:360000,available:false,stock:0,emoji:"🍓"},
{id:5,name:"بلوبری",category:"میوه تزئینی",unit:"هر بسته",price:310000,available:true,stock:8,emoji:"🫐"},
{id:6,name:"هندوانه",category:"میوه پایه",unit:"هر کیلوگرم",price:65000,available:true,stock:30,emoji:"🍉"},
{id:7,name:"پاپایا",category:"میوه اصلی",unit:"هر کیلوگرم",price:390000,available:true,stock:6,emoji:"🍈"},
{id:8,name:"گل خوراکی",category:"تزئینات",unit:"هر بسته",price:180000,available:false,stock:0,emoji:"🌺"}
];
const money=(n:number)=>n.toLocaleString("fa-IR")+" تومان";

export default function CatalogPage(){
 const [items,setItems]=useState(seed);
 const [category,setCategory]=useState("همه");
 const [query,setQuery]=useState("");
 const [editing,setEditing]=useState<Item|null>(null);
 const [notice,setNotice]=useState("");
 const visible=useMemo(()=>items.filter(i=>(category==="همه"||i.category===category)&&(!query||i.name.includes(query))),[items,category,query]);
 const toggle=(id:number)=>{setItems(v=>v.map(i=>i.id===id?{...i,available:!i.available}:i));setNotice("وضعیت نمایش و سفارش‌پذیری در پیش‌نمایش تغییر کرد.");};
 const save=()=>{if(!editing)return;setItems(v=>v.map(i=>i.id===editing.id?editing:i));setEditing(null);setNotice("تغییرات نمونه ذخیره شد.");};
 return <main className={styles.page}>
  <header className={styles.top}><Link href="/admin"><ArrowRight size={16}/> بازگشت به داشبورد</Link><b>🍍 فروشگاه FreshJoy</b></header>
  <div className={styles.wrap}>
   <div className={styles.heading}><div><span>مدیریت فروشگاه</span><h1>محصولات و میوه‌ها</h1><p>کاتالوگ فروشگاه، قیمت و موجودی قابل سفارش را مدیریت کن.</p></div><button className={styles.add} onClick={()=>setNotice("فرم افزودن محصول در مرحله بعد تکمیل می‌شود.")}><Plus size={16}/> افزودن محصول</button></div>
   <div className={styles.summary}><div><Package/><span>کل اقلام کاتالوگ</span><b>{items.length.toLocaleString("fa-IR")}</b></div><div><Leaf/><span>قابل سفارش</span><b>{items.filter(i=>i.available).length.toLocaleString("fa-IR")}</b></div><div><Cherry/><span>ناموجود</span><b>{items.filter(i=>!i.available).length.toLocaleString("fa-IR")}</b></div></div>
   <section className={styles.panel}>
    <div className={styles.tools}><div className={styles.search}><Search size={16}/><input value={query} onChange={e=>setQuery(e.target.value)} placeholder="جست‌وجوی نام محصول..."/></div><span><SlidersHorizontal size={15}/> دسته‌بندی</span></div>
    <div className={styles.tabs}>{["همه","میوه پایه","میوه اصلی","میوه تزئینی","تزئینات"].map(c=><button key={c} onClick={()=>setCategory(c)} className={category===c?styles.active:styles.tab}>{c}</button>)}</div>
    <div className={styles.grid}>{visible.map(item=><article className={styles.card} key={item.id}>
      <div className={styles.productVisual}><span>{item.emoji}</span><small>{item.category}</small></div>
      <div className={styles.info}><h3>{item.name}</h3><small>{item.unit}</small><b>{money(item.price)}</b><div className={styles.stock}><span>موجودی قابل سفارش</span><strong>{item.stock.toLocaleString("fa-IR")}</strong></div>
       <div className={styles.actions}><button onClick={()=>setEditing({...item})}><Pencil size={14}/> ویرایش</button><button onClick={()=>toggle(item.id)} className={item.available?styles.hide:styles.show}>{item.available?<><EyeOff size={14}/> ناموجود کن</>:<><Eye size={14}/> موجود کن</>}</button></div>
       <span className={item.available?styles.available:styles.unavailable}>{item.available?"قابل سفارش":"فعلاً ناموجود"}</span>
      </div>
    </article>)}</div>
    {visible.length===0&&<div className={styles.empty}>محصولی با این مشخصات پیدا نشد.</div>}
   </section>
   <p className={styles.note}>موجودی این بخش فقط برای تعیین موجود یا ناموجود بودن و مقدار قابل سفارش است؛ مدیریت انبار و تأمین کالا جزو محدوده این سامانه نیست.</p>
  </div>
  {editing&&<div className={styles.overlay} onClick={()=>setEditing(null)}><section className={styles.modal} onClick={e=>e.stopPropagation()}><div className={styles.modalHead}><h2>ویرایش {editing.name}</h2><button onClick={()=>setEditing(null)}><X/></button></div><label>نام محصول<input value={editing.name} onChange={e=>setEditing({...editing,name:e.target.value})}/></label><label>قیمت (تومان)<input type="number" value={editing.price} onChange={e=>setEditing({...editing,price:Number(e.target.value)})}/></label><label>مقدار قابل سفارش<input type="number" min="0" value={editing.stock} onChange={e=>setEditing({...editing,stock:Number(e.target.value),available:Number(e.target.value)>0?editing.available:false})}/></label><label className={styles.check}><input type="checkbox" checked={editing.available} onChange={e=>setEditing({...editing,available:e.target.checked})}/> این محصول قابل سفارش باشد</label><button className={styles.save} onClick={save}>ذخیره تغییرات</button></section></div>}
  {notice&&<div className={styles.toast}>{notice}<button onClick={()=>setNotice("")}><X size={14}/></button></div>}
 </main>;
}
