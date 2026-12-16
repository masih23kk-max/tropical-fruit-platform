"use client";

import { useCallback, useEffect, useMemo, useState } from "react";
import Link from "next/link";
import { useParams } from "next/navigation";
import { ArrowRight, RefreshCw, Search, ClipboardList } from "lucide-react";

type OrderStatus = "NEW" | "CONFIRMED" | "WAITING_PREPARATION" | "WASHING" | "CUTTING" | "ARRANGING" | "PACKAGING" | "READY_FOR_PICKUP" | "OUT_FOR_DELIVERY" | "DELIVERED" | "CANCELLED";
type OrderRow = {
  id: string; orderNumber: string; status: OrderStatus; paymentStatus: string;
  deliveryMethod: string; scheduledFor: string | null; total: string | number;
  currency: string; createdAt: string; customer: { fullName: string | null; phone: string } | null;
  items: { id: string; itemName: string; itemType: string; quantity: string | number; unit: string; lineTotal: string | number }[];
};

const labels: Record<OrderStatus,string> = {
  NEW:"سفارش جدید", CONFIRMED:"تأییدشده", WAITING_PREPARATION:"در انتظار آماده‌سازی",
  WASHING:"در حال شست‌وشو", CUTTING:"در حال برش", ARRANGING:"در حال چیدمان",
  PACKAGING:"در حال بسته‌بندی", READY_FOR_PICKUP:"آماده تحویل",
  OUT_FOR_DELIVERY:"ارسال‌شده", DELIVERED:"تحویل‌شده", CANCELLED:"لغوشده",
};
const statusOptions = Object.keys(labels) as OrderStatus[];
const money = (value:string|number) => Number(value).toLocaleString("fa-IR") + " ریال";
const date = (value:string) => new Date(value).toLocaleString("fa-IR",{dateStyle:"medium",timeStyle:"short"});

export default function StoreOrdersPage() {
  const { slug } = useParams<{slug:string}>();
  const [orders,setOrders] = useState<OrderRow[]>([]);
  const [role,setRole] = useState("");
  const [query,setQuery] = useState("");
  const [loading,setLoading] = useState(true);
  const [error,setError] = useState("");
  const [busy,setBusy] = useState("");

  const load = useCallback(async () => {
    setLoading(true); setError("");
    try {
      const [ordersResponse,contextResponse] = await Promise.all([
        fetch(`/api/stores/${encodeURIComponent(slug)}/orders?limit=100`,{cache:"no-store"}),
        fetch(`/api/stores/${encodeURIComponent(slug)}/admin/context`,{cache:"no-store"}),
      ]);
      const ordersData = await ordersResponse.json();
      const contextData = await contextResponse.json();
      if (!ordersResponse.ok) throw new Error(ordersData.error || "دریافت سفارش‌ها ناموفق بود.");
      if (!contextResponse.ok) throw new Error(contextData.error || "دریافت سطح دسترسی ناموفق بود.");
      setOrders(ordersData.orders ?? []);
      setRole(contextData.store?.role ?? "");
    } catch(e) {
      setError(e instanceof Error ? e.message : "خطای نامشخص");
    } finally { setLoading(false); }
  }, [slug]);

  useEffect(() => { void load(); }, [load]);

  const visible = useMemo(() => orders.filter(order => {
    const q=query.trim().toLocaleLowerCase();
    return !q || [order.orderNumber,order.customer?.fullName ?? "",order.customer?.phone ?? "",...order.items.map(i=>i.itemName)].some(v=>v.toLocaleLowerCase().includes(q));
  }),[orders,query]);

  async function changeStatus(orderId:string,status:OrderStatus) {
    setBusy(orderId); setError("");
    try {
      const response=await fetch(`/api/stores/${encodeURIComponent(slug)}/orders/${encodeURIComponent(orderId)}`,{
        method:"PATCH",headers:{"Content-Type":"application/json"},body:JSON.stringify({status})
      });
      const data=await response.json();
      if(!response.ok) throw new Error(data.error || "تغییر وضعیت سفارش ناموفق بود.");
      setOrders(current=>current.map(order=>order.id===orderId?{...order,status:data.order.status}:order));
    } catch(e) {
      setError(e instanceof Error?e.message:"خطای نامشخص");
    } finally { setBusy(""); }
  }

  return <main dir="rtl" style={{minHeight:"100vh",background:"#f5f2e9",padding:"26px 16px",color:"#294634"}}>
    <div style={{maxWidth:1100,margin:"0 auto"}}>
      <Link href={`/s/${encodeURIComponent(slug)}/admin`} style={{display:"inline-flex",alignItems:"center",gap:8,color:"#245b43",textDecoration:"none",fontSize:13}}><ArrowRight size={17}/> بازگشت به پنل فروشگاه</Link>
      <header style={{display:"flex",justifyContent:"space-between",alignItems:"center",gap:12,margin:"26px 0"}}>
        <div><small style={{color:"#b17d42"}}>مدیریت فروشگاه</small><h1 style={{margin:"6px 0",fontSize:25}}>سفارش‌ها</h1><p style={{margin:0,color:"#7d897d",fontSize:12}}>اطلاعات زنده سفارش‌های همین فروشگاه</p></div>
        <button onClick={()=>void load()} style={buttonStyle}><RefreshCw size={15}/> تازه‌سازی</button>
      </header>
      <div style={{display:"flex",alignItems:"center",gap:10,background:"white",border:"1px solid #e8e5da",borderRadius:12,padding:"11px 14px",marginBottom:15}}>
        <Search size={17}/><input value={query} onChange={e=>setQuery(e.target.value)} placeholder="جست‌وجو در کد سفارش، مشتری یا اقلام…" style={{border:0,outline:0,flex:1,minWidth:0,font: "inherit",fontSize:13}}/>
      </div>
      {error&&<p role="alert" style={{background:"#fae9e5",color:"#9d493e",padding:12,borderRadius:10,fontSize:12}}>{error}</p>}
      {loading?<p>در حال دریافت سفارش‌ها…</p>:visible.length===0?<div style={emptyStyle}><ClipboardList size={28}/><b>سفارشی برای نمایش وجود ندارد.</b></div>:(
        <div style={{display:"grid",gap:12}}>
          {visible.map(order=><article key={order.id} style={cardStyle}>
            <div style={{display:"flex",justifyContent:"space-between",gap:10,flexWrap:"wrap"}}>
              <div><b style={{fontSize:15}}>{order.orderNumber}</b><p style={{margin:"5px 0",fontSize:12,color:"#758276"}}>{order.customer?.fullName || "مشتری مهمان"} · {order.customer?.phone || "بدون شماره"}</p></div>
              <strong>{money(order.total)}</strong>
            </div>
            <div style={{fontSize:12,color:"#69766a",lineHeight:2}}>{order.items.map(item=>item.itemName+" × "+Number(item.quantity).toLocaleString("fa-IR")).join("، ") || "بدون ردیف کالا"}</div>
            <div style={{display:"flex",justifyContent:"space-between",alignItems:"center",gap:10,flexWrap:"wrap",marginTop:10,paddingTop:10,borderTop:"1px solid #f0eee7"}}>
              <span style={{fontSize:11,color:"#8a9488"}}>{date(order.createdAt)}</span>
              <select aria-label="وضعیت سفارش" value={order.status} disabled={role==="STORE_STAFF"||busy===order.id} onChange={e=>void changeStatus(order.id,e.target.value as OrderStatus)} style={{...selectStyle,opacity: role === "STORE_STAFF" ? 0.65 : 1}}>
                {statusOptions.map(status=><option key={status} value={status}>{labels[status]}</option>)}
              </select>
            </div>
          </article>)}
        </div>
      )}
    </div>
  </main>;
}

const buttonStyle:React.CSSProperties={display:"inline-flex",alignItems:"center",gap:8,border:0,borderRadius:10,padding:"10px 13px",background:"#245b43",color:"white",cursor:"pointer",fontSize:12};
const cardStyle:React.CSSProperties={background:"white",border:"1px solid #e8e5da",borderRadius:16,padding:16,boxShadow:"0 5px 18px #29463408"};
const emptyStyle:React.CSSProperties={background:"white",borderRadius:16,padding:35,display:"grid",justifyItems:"center",gap:10,color:"#758276"};
const selectStyle:React.CSSProperties={maxWidth:"100%",border:"1px solid #e5e8df",borderRadius:9,padding:"8px 10px",background:"#f8f8f4",color:"#294634",font:"inherit",fontSize:12};
