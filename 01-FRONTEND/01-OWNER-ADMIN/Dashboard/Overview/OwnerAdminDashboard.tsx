import React, { useMemo, useState } from "react";\nimport type { OwnerAdminNavItem } from "../Navigation/OwnerAdminSidebar";

type Order = { id: string; store: string; customer: string; amount: number; status: string; time: string };
const seedOrders: Order[] = [
 {id:"#TM-1048",store:"Tropical Fruit",customer:"نگار محمدی",amount:1290000,status:"تکمیل شده",time:"۱۵:۴۰"},
 {id:"#TM-1047",store:"Fruit Paradise",customer:"آرمان رضایی",amount:990000,status:"در حال آماده‌سازی",time:"۱۵:۳۵"},
 {id:"#TM-1046",store:"Fresh Fruits",customer:"سارا کریمی",amount:1590000,status:"تکمیل شده",time:"۱۵:۳۰"},
 {id:"#TM-1045",store:"Tropical Land",customer:"علی احمدی",amount:3120000,status:"در انتظار تأیید",time:"۱۵:۲۵"},
];
const money=(n:number)=>n.toLocaleString("fa-IR");
const styles:Record<string,React.CSSProperties>={
 page:{minHeight:"100vh",background:"radial-gradient(ellipse at 75% -10%,#2d397a 0,transparent 45%),#0b1230",color:"#f5f4ff",fontFamily:"Vazirmatn,Tahoma,Arial,sans-serif",direction:"rtl",padding:22,boxSizing:"border-box"},
 shell:{maxWidth:1480,margin:"0 auto",display:"grid",gridTemplateColumns:"220px minmax(0,1fr)",gap:18},
 sidebar:{background:"#101a3c",border:"1px solid #293866",borderRadius:24,padding:17,display:"flex",flexDirection:"column",gap:8,minHeight:"calc(100vh - 44px)"},
 brand:{display:"flex",alignItems:"center",gap:10,padding:"5px 4px 20px"},
 logo:{width:48,height:48,borderRadius:16,display:"grid",placeItems:"center",background:"linear-gradient(135deg,#36d99c,#ffbd45)",fontSize:25,boxShadow:"0 8px 25px #0004"},
 nav:{padding:"11px 13px",borderRadius:13,color:"#aab7df",fontSize:12,display:"flex",gap:10,alignItems:"center"},
 active:{background:"linear-gradient(100deg,#7548ee,#4a35b7)",color:"#fff",boxShadow:"0 8px 20px #5d43ce44"},
 main:{minWidth:0},
 header:{display:"flex",justifyContent:"space-between",alignItems:"center",gap:12,flexWrap:"wrap",marginBottom:17},
 title:{margin:0,fontSize:23,fontWeight:900},
 muted:{color:"#aab7df",fontSize:11},
 card:{background:"linear-gradient(145deg,#1b2854,#121d42)",border:"1px solid #2e4075",borderRadius:20,padding:17,minWidth:0,boxShadow:"0 12px 30px #0002"},
 button:{font: "inherit",border:"1px solid #344477",background:"#202f60",color:"#f5f4ff",borderRadius:12,padding:"9px 13px",fontSize:12,cursor:"pointer"},
 primary:{font:"inherit",border:0,background:"linear-gradient(110deg,#7850ed,#4b35b9)",color:"#fff",borderRadius:12,padding:"10px 15px",fontSize:12,fontWeight:800,cursor:"pointer"},
};
export default function OwnerAdminDashboard({onNavigate}:{onNavigate?:(item:OwnerAdminNavItem)=>void}):React.ReactElement{
 const [orders,setOrders]=useState(seedOrders);const [range,setRange]=useState("۷ روز اخیر");const [query,setQuery]=useState("");const [showCreate,setShowCreate]=useState(false);const [shopName,setShopName]=useState("");const [shops,setShops]=useState(["Tropical Fruit","Fruit Paradise","Fresh Fruits","Tropical Land"]);const [notice,setNotice]=useState("");
 const total=orders.reduce((sum,o)=>sum+o.amount,0);const filtered=orders.filter(o=>(o.id+" "+o.store+" "+o.customer).toLowerCase().includes(query.toLowerCase()));
 const bars=useMemo(()=>range==="۳۰ روز اخیر"?[45,62,54,76,68,85,72,92,65,82,96,75]:[52,73,61,88,67,81,58], [range]);
 const flash=(text:string)=>{setNotice(text);window.setTimeout(()=>setNotice(""),2600)};
 const updateStatus=(id:string,status:string)=>setOrders(current=>current.map(o=>o.id===id?{...o,status}:o));
 return <main style={styles.page}><div style={styles.shell}>
 <aside style={styles.sidebar}><div style={styles.brand}><div style={styles.logo}>🍍</div><div><b style={{display:"block",fontSize:15}}>Tropical Modern</b><small style={styles.muted}>Platform Owner Panel</small></div></div>
 {([{id:"overview",icon:"▦",label:"داشبورد مرکزی"},{id:"stores",icon:"🏪",label:"فروشگاه‌ها"},{id:"subscriptions",icon:"♛",label:"اشتراک‌ها"},{id:"payments",icon:"▣",label:"درآمد و پرداخت‌ها"},{id:"customers",icon:"♙",label:"کاربران"},{id:"reports",icon:"▤",label:"گزارش‌ها"},{id:"settings",icon:"⚙",label:"تنظیمات سیستم"}] as {id:OwnerAdminNavItem;icon:string;label:string}[]).map((item)=><button type="button" key={item.id} onClick={()=>onNavigate?.(item.id)} style={{...styles.nav,...(item.id==="overview"?styles.active:{}),border:0,background:item.id==="overview"?"linear-gradient(100deg,#7548ee,#4a35b7)":"transparent",cursor:"pointer",fontFamily:"inherit",textAlign:"right",width:"100%"}}><span>{item.icon}</span>{item.label}</button>)}
 <div style={{marginTop:"auto",borderTop:"1px solid #2e4075",paddingTop:14}}><small style={styles.muted}>فروشگاه شما</small><b style={{display:"block",margin:"5px 0"}}>Tropical Modern</b><span style={{color:"#35d99c",fontSize:11}}>● آنلاین</span></div></aside>
 <section style={styles.main}><header style={styles.header}><div><h1 style={styles.title}>داشبورد مدیریت مرکزی</h1><p style={{...styles.muted,margin:"4px 0"}}>نمای کلی عملکرد پلتفرم و فروشگاه‌ها</p></div><div style={{display:"flex",gap:9,flexWrap:"wrap",alignItems:"center"}}><span style={{...styles.button,color:"#35d99c"}}>● سیستم آنلاین</span><button style={styles.primary} onClick={()=>setShowCreate(true)}>＋ افزودن فروشگاه</button></div></header>
 <section style={{display:"grid",gridTemplateColumns:"repeat(4,minmax(0,1fr))",gap:12}}>
 {[
 {label:"فروش امروز",value:money(total||6890000),icon:"💰",tone:"#35d99c",trend:"↑ +۱۵٪"},
 {label:"سفارش‌های امروز",value:money(orders.length+24),icon:"🛒",tone:"#a88aff",trend:"↑ +۱۲٪"},
 {label:"فروشگاه‌های فعال",value:money(shops.length),icon:"🏪",tone:"#ffb84c",trend:"↑ +۳٪"},
 {label:"امتیاز پلتفرم",value:"۴.۹",icon:"⭐",tone:"#78baff",trend:"↑ +۰.۱"},
 ].map(m=><article key={m.label} style={styles.card}><div style={{display:"flex",justifyContent:"space-between",alignItems:"center",color:"#aab7df",fontSize:12}}><span>{m.label}</span><span style={{background:m.tone+"22",color:m.tone,borderRadius:12,padding:9,fontSize:20}}>{m.icon}</span></div><strong style={{display:"block",fontSize:26,fontWeight:900,margin:"8px 0"}}>{m.value}</strong><small style={{color:m.tone}}>{m.trend} نسبت به دوره قبل</small></article>)}
 </section>
 <section style={{display:"grid",gridTemplateColumns:"minmax(0,1.45fr) minmax(260px,.8fr)",gap:12,marginTop:14}}>
 <article style={styles.card}><div style={{display:"flex",justifyContent:"space-between",gap:10,alignItems:"center",flexWrap:"wrap"}}><h2 style={{fontSize:15,margin:0}}>آمار فروش و روند رشد</h2><select value={range} onChange={e=>setRange(e.target.value)} style={{...styles.button,background:"#111b40"}}><option>۷ روز اخیر</option><option>۳۰ روز اخیر</option></select></div>
 <div style={{height:220,display:"flex",alignItems:"end",gap:10,padding:"18px 4px 0",marginTop:10,borderBottom:"1px solid #344477",background:"repeating-linear-gradient(to bottom,transparent 0 52px,#25345d 53px)"}}>{bars.map((v,i)=><div key={i} title={String(v)} style={{height:v+"%",flex:1,minWidth:7,borderRadius:"8px 8px 0 0",background:i%2?"linear-gradient(180deg,#38dfb3,#168f99)":"linear-gradient(180deg,#9b65ff,#4e54dd)"}}/>)}</div><div style={{display:"flex",justifyContent:"space-between",color:"#aab7df",fontSize:10,marginTop:8}}>{(range==="۳۰ روز اخیر"?["۱","۵","۱۰","۱۵","۲۰","۲۵","۳۰"]:["شنبه","یکشنبه","دوشنبه","سه‌شنبه","چهارشنبه","پنجشنبه","جمعه"]).map(x=><span key={x}>{x}</span>)}</div></article>
 <article style={styles.card}><div style={{display:"flex",justifyContent:"space-between",alignItems:"center"}}><h2 style={{fontSize:15,margin:0}}>وضعیت سیستم</h2><span style={{color:"#35d99c"}}>●</span></div>{[["API و سرویس‌ها","فعال"],["دیتابیس","متصل"],["فروشگاه‌ها","پاسخ‌گو"],["پرداخت آنلاین","در انتظار اتصال"],["اعلان‌ها","در انتظار اتصال"]].map((x,i)=><div key={x[0]} style={{display:"flex",justifyContent:"space-between",padding:"13px 0",borderBottom:"1px solid #2e4075",fontSize:12}}><span>{x[0]}</span><b style={{color:i<3?"#35d99c":"#ffbd45"}}>{i<3?"✓ ":"◌ "}{x[1]}</b></div>)}</article>
 </section>
 <article style={{...styles.card,marginTop:14}}><div style={{display:"flex",justifyContent:"space-between",alignItems:"center",gap:10,flexWrap:"wrap",marginBottom:12}}><h2 style={{fontSize:15,margin:0}}>آخرین سفارش‌ها</h2><input value={query} onChange={e=>setQuery(e.target.value)} placeholder="جستجوی سفارش یا مشتری…" style={{font:"inherit",fontSize:12,color:"#f5f4ff",background:"#101a3c",border:"1px solid #344477",borderRadius:11,padding:"9px 12px",minWidth:180}}/></div>
 <div style={{overflowX:"auto"}}><table style={{width:"100%",borderCollapse:"collapse",minWidth:650,fontSize:12}}><thead><tr>{["کد سفارش","فروشگاه","مشتری","مبلغ (تومان)","زمان","وضعیت"].map(h=><th key={h} style={{textAlign:"right",padding:11,color:"#aab7df",borderBottom:"1px solid #344477"}}>{h}</th>)}</tr></thead><tbody>{filtered.map(o=><tr key={o.id}>{[o.id,o.store,o.customer,money(o.amount),o.time].map(v=><td key={v} style={{padding:11,borderBottom:"1px solid #28365e"}}>{v}</td>)}<td style={{padding:11,borderBottom:"1px solid #28365e"}}><select value={o.status} onChange={e=>updateStatus(o.id,e.target.value)} style={{font:"inherit",fontSize:11,color:"#f5f4ff",background:"#17244d",border:"1px solid #344477",borderRadius:10,padding:6}}>{["در انتظار تأیید","در حال آماده‌سازی","آماده تحویل","تکمیل شده","لغو شده"].map(s=><option key={s}>{s}</option>)}</select></td></tr>)}</tbody></table>{!filtered.length&&<p style={{textAlign:"center",color:"#aab7df"}}>سفارشی یافت نشد.</p>}</div><p style={{...styles.muted,marginBottom:0}}>اطلاعات این داشبورد در این نسخه به‌صورت نمونه است؛ برای داده‌های عملیاتی باید API و دیتابیس به آن متصل شوند.</p></article>
 </section></div>{showCreate&&<div role="dialog" aria-modal="true" style={{position:"fixed",inset:0,background:"#050a1dcc",display:"grid",placeItems:"center",padding:20,zIndex:10}}><section style={{...styles.card,width:"min(420px,100%)"}}><h2 style={{marginTop:0,fontSize:18}}>افزودن فروشگاه</h2><label style={{fontSize:12,color:"#aab7df"}}>نام فروشگاه</label><input value={shopName} onChange={e=>setShopName(e.target.value)} placeholder="نام فروشگاه جدید" style={{display:"block",width:"100%",boxSizing:"border-box",margin:"8px 0 15px",font:"inherit",color:"#fff",background:"#101a3c",border:"1px solid #344477",borderRadius:11,padding:11}}/><div style={{display:"flex",gap:9}}><button style={styles.primary} onClick={()=>{if(shopName.trim()){setShops(s=>[...s,shopName.trim()]);setShopName("");setShowCreate(false);flash("فروشگاه به فهرست نمونه افزوده شد")}}}>افزودن</button><button style={styles.button} onClick={()=>setShowCreate(false)}>انصراف</button></div></section></div>}{notice&&<div role="status" style={{position:"fixed",bottom:20,left:20,background:"#164337",border:"1px solid #35d99c",padding:"12px 17px",borderRadius:13}}>{notice}</div>}
 <style>{ "@media(max-width:900px){.tm-unused{display:none}} @media(max-width:720px){main[style]{} }" }</style></main>;
}
