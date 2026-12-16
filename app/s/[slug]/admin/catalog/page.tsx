"use client";

import { useCallback, useEffect, useState } from "react";
import Link from "next/link";
import { useParams } from "next/navigation";
import { ArrowRight, Plus, RefreshCw, Eye, EyeOff } from "lucide-react";

type CatalogItem = {
  id:string; type:"FRUIT"|"CONTAINER"|"DECORATION"|"READY_PACK"|"SERVICE";
  name:string; description:string|null; price:string|number; unit:string;
  availableQty:string|number|null; isAvailable:boolean; isActive:boolean;
  category:{id:string;name:string}|null;
};
const types:Record<CatalogItem["type"],string>={FRUIT:"میوه",CONTAINER:"ظرف",DECORATION:"تزئینات",READY_PACK:"پک آماده",SERVICE:"خدمات"};
const money=(value:string|number)=>Number(value).toLocaleString("fa-IR")+" ریال";

export default function StoreCatalogPage(){
  const {slug}=useParams<{slug:string}>();
  const [items,setItems]=useState<CatalogItem[]>([]);
  const [role,setRole]=useState("");
  const [loading,setLoading]=useState(true);
  const [error,setError]=useState("");
  const [busy,setBusy]=useState("");
  const [showForm,setShowForm]=useState(false);
  const [name,setName]=useState("");
  const [type,setType]=useState<CatalogItem["type"]>("FRUIT");
  const [price,setPrice]=useState("");
  const [unit,setUnit]=useState("کیلوگرم");
  const [quantity,setQuantity]=useState("");

  const load=useCallback(async()=>{
    setLoading(true);setError("");
    try{
      const [itemsResponse,contextResponse]=await Promise.all([
        fetch(`/api/stores/${encodeURIComponent(slug)}/catalog`,{cache:"no-store"}),
        fetch(`/api/stores/${encodeURIComponent(slug)}/admin/context`,{cache:"no-store"})
      ]);
      const itemsData=await itemsResponse.json();const contextData=await contextResponse.json();
      if(!itemsResponse.ok)throw new Error(itemsData.error||"دریافت کاتالوگ ناموفق بود.");
      if(!contextResponse.ok)throw new Error(contextData.error||"دریافت سطح دسترسی ناموفق بود.");
      setItems(itemsData.items??[]);setRole(contextData.store?.role??"");
    }catch(e){setError(e instanceof Error?e.message:"خطای نامشخص");}
    finally{setLoading(false);}
  },[slug]);
  useEffect(()=>{void load();},[load]);

  async function createItem(e:React.FormEvent){
    e.preventDefault();setError("");
    const parsedPrice=Number(price);const parsedQty=quantity===""?null:Number(quantity);
    if(name.trim().length<2||!Number.isFinite(parsedPrice)||parsedPrice<0||(parsedQty!==null&&(!Number.isFinite(parsedQty)||parsedQty<0))){
      setError("نام، قیمت و مقدار قابل سفارش را بررسی کن.");return;
    }
    setBusy("new");
    try{
      const response=await fetch(`/api/stores/${encodeURIComponent(slug)}/catalog`,{
        method:"POST",headers:{"Content-Type":"application/json"},
        body:JSON.stringify({name:name.trim(),type,price:parsedPrice,unit,availableQty:parsedQty})
      });
      const data=await response.json();if(!response.ok)throw new Error(data.error||"ثبت محصول ناموفق بود.");
      setItems(current=>[data.item,...current]);setName("");setPrice("");setQuantity("");setShowForm(false);
    }catch(e){setError(e instanceof Error?e.message:"خطای نامشخص");}
    finally{setBusy("");}
  }

  async function toggleAvailability(item:CatalogItem){
    setBusy(item.id);setError("");
    try{
      const response=await fetch(`/api/stores/${encodeURIComponent(slug)}/catalog`,{
        method:"PATCH",headers:{"Content-Type":"application/json"},
        body:JSON.stringify({id:item.id,isAvailable:!item.isAvailable})
      });
      const data=await response.json();if(!response.ok)throw new Error(data.error||"به‌روزرسانی محصول ناموفق بود.");
      setItems(current=>current.map(value=>value.id===item.id?data.item:value));
    }catch(e){setError(e instanceof Error?e.message:"خطای نامشخص");}
    finally{setBusy("");}
  }

  const canEdit=role==="STORE_OWNER"||role==="STORE_MANAGER";
  return <main dir="rtl" style={{minHeight:"100vh",background:"#f5f2e9",padding:"26px 16px",color:"#294634"}}>
    <div style={{maxWidth:1100,margin:"0 auto"}}>
      <Link href={`/s/${encodeURIComponent(slug)}/admin`} style={{display:"inline-flex",alignItems:"center",gap:8,color:"#245b43",textDecoration:"none",fontSize:13}}><ArrowRight size={17}/> بازگشت به پنل فروشگاه</Link>
      <header style={{display:"flex",justifyContent:"space-between",alignItems:"center",gap:12,flexWrap:"wrap",margin:"26px 0"}}>
        <div><small style={{color:"#b17d42"}}>مدیریت فروشگاه</small><h1 style={{margin:"6px 0",fontSize:25}}>محصولات و میوه‌ها</h1><p style={{margin:0,color:"#7d897d",fontSize:12}}>کاتالوگ واقعی فروشگاه، قیمت و مقدار قابل سفارش</p></div>
        <div style={{display:"flex",gap:8}}>
          <button onClick={()=>void load()} style={buttonStyle}><RefreshCw size={15}/> تازه‌سازی</button>
          {canEdit&&<button onClick={()=>setShowForm(!showForm)} style={{...buttonStyle,background:"#e99a3f",color:"#2d432f"}}><Plus size={16}/> محصول جدید</button>}
        </div>
      </header>
      {error&&<p role="alert" style={{background:"#fae9e5",color:"#9d493e",padding:12,borderRadius:10,fontSize:12}}>{error}</p>}
      {showForm&&<form onSubmit={createItem} style={formStyle}>
        <h2 style={{fontSize:16,margin:"0 0 8px"}}>افزودن به کاتالوگ</h2>
        <label style={fieldStyle}>نام محصول<input required minLength={2} value={name} onChange={e=>setName(e.target.value)} style={inputStyle}/></label>
        <label style={fieldStyle}>نوع<select value={type} onChange={e=>setType(e.target.value as CatalogItem["type"])} style={inputStyle}>{Object.entries(types).map(([key,label])=><option key={key} value={key}>{label}</option>)}</select></label>
        <label style={fieldStyle}>قیمت (ریال)<input required type="number" min="0" value={price} onChange={e=>setPrice(e.target.value)} style={inputStyle}/></label>
        <label style={fieldStyle}>واحد<input value={unit} onChange={e=>setUnit(e.target.value)} style={inputStyle}/></label>
        <label style={fieldStyle}>مقدار قابل سفارش<input type="number" min="0" value={quantity} onChange={e=>setQuantity(e.target.value)} placeholder="خالی = بدون محدودیت مقداری" style={inputStyle}/></label>
        <div style={{display:"flex",gap:8}}><button disabled={busy==="new"} style={buttonStyle}>{busy==="new"?"در حال ثبت…":"ثبت محصول"}</button><button type="button" onClick={()=>setShowForm(false)} style={{...buttonStyle,background:"#edf1e8",color:"#245b43"}}>انصراف</button></div>
      </form>}
      {loading?<p>در حال دریافت کاتالوگ…</p>:items.length===0?<div style={emptyStyle}>هنوز محصولی برای این فروشگاه ثبت نشده است.</div>:(
        <div style={{display:"grid",gridTemplateColumns:"repeat(auto-fit,minmax(240px,1fr))",gap:13}}>
          {items.map(item=><article key={item.id} style={cardStyle}>
            <div style={{display:"flex",justifyContent:"space-between",gap:10,alignItems:"start"}}><div><b>{item.name}</b><small style={{display:"block",marginTop:5,color:"#8a9488"}}>{types[item.type]}{item.category?" · "+item.category.name:""}</small></div><span style={{fontSize:11,color:item.isAvailable&&item.isActive?"#438052":"#b36a4e"}}>{item.isActive?(item.isAvailable?"قابل سفارش":"ناموجود"):"غیرفعال"}</span></div>
            <strong style={{display:"block",margin:"18px 0 7px",fontSize:18}}>{money(item.price)}</strong>
            <small style={{color:"#8a9488"}}>{item.availableQty===null?"بدون محدودیت مقداری": "مقدار قابل سفارش: "+Number(item.availableQty).toLocaleString("fa-IR")+" "+item.unit}</small>
            {canEdit&&<button disabled={busy===item.id} onClick={()=>void toggleAvailability(item)} style={{...buttonStyle,width:"100%",justifyContent:"center",marginTop:15,background:item.isAvailable?"#f8e9e4":"#e7f0e5",color:item.isAvailable?"#a85e4d":"#39734e"}}>
              {item.isAvailable?<><EyeOff size={15}/> ناموجود کردن</>:<><Eye size={15}/> قابل سفارش کردن</>}
            </button>}
          </article>)}
        </div>
      )}
      <p style={{fontSize:11,color:"#8b9588",lineHeight:2,marginTop:18}}>موجودی در این سامانه فقط مقدار قابل سفارش را مشخص می‌کند و جایگزین سیستم انبارداری نیست.</p>
    </div>
  </main>;
}

const buttonStyle:React.CSSProperties={display:"inline-flex",alignItems:"center",gap:8,border:0,borderRadius:10,padding:"10px 13px",background:"#245b43",color:"white",cursor:"pointer",fontSize:12};
const cardStyle:React.CSSProperties={background:"white",border:"1px solid #e8e5da",borderRadius:16,padding:17,boxShadow:"0 5px 18px #29463408"};
const emptyStyle:React.CSSProperties={background:"white",borderRadius:16,padding:35,textAlign:"center",color:"#758276"};
const formStyle:React.CSSProperties={display:"grid",gridTemplateColumns:"repeat(auto-fit,minmax(180px,1fr))",gap:12,background:"white",border:"1px solid #e8e5da",borderRadius:16,padding:18,marginBottom:16};
const fieldStyle:React.CSSProperties={display:"grid",gap:6,fontSize:11,color:"#647166"};
const inputStyle:React.CSSProperties={width:"100%",boxSizing:"border-box",border:"1px solid #e5e8df",borderRadius:9,padding:"10px",font:"inherit",fontSize:12,background:"#fbfbf8",color:"#294634"};
