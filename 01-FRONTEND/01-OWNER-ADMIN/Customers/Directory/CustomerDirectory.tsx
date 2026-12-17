import React,{useMemo,useState}from"react";

export type Customer={id:string;name:string;phone:string;email?:string;orders:number;totalSpent:number;joinedAt:string;status:"فعال"|"مسدود"};
const demo:Customer[]=[
{id:"CU-1001",name:"نگار محمدی",phone:"0912•••1024",email:"negar@example.test",orders:12,totalSpent:18450000,joinedAt:"۱۴۰۵/۰۸/۱۲",status:"فعال"},
{id:"CU-1002",name:"آرمان رضایی",phone:"0935•••7712",orders:8,totalSpent:12600000,joinedAt:"۱۴۰۵/۰۹/۰۳",status:"فعال"},
{id:"CU-1003",name:"سارا کریمی",phone:"0917•••4431",orders:2,totalSpent:2100000,joinedAt:"۱۴۰۵/۱۰/۰۱",status:"مسدود"},
];
const money=(n:number)=>new Intl.NumberFormat("fa-IR").format(n)+" تومان";
export default function CustomerDirectory({customers=demo,onCustomerStatusChange}:{customers?:Customer[];onCustomerStatusChange?:(id:string,status:Customer["status"])=>void}):React.ReactElement{
 const [q,setQ]=useState("");const [filter,setFilter]=useState("همه");
 const list=useMemo(()=>customers.filter(c=>(filter==="همه"||c.status===filter)&&[c.name,c.id,c.phone,c.email??""].some(s=>s.toLocaleLowerCase("fa").includes(q.trim().toLocaleLowerCase("fa")))),[customers,q,filter]);
 const field:React.CSSProperties={background:"#1c1a2a",border:"1px solid #343047",borderRadius:9,padding:"9px 11px",color:"#e9e5ff",font:"11px Tahoma,Arial"};
 return <main dir="rtl" style={{fontFamily:"Tahoma,Arial,sans-serif",background:"#11101b",color:"#f4f1ff",padding:20,borderRadius:16}}><header style={{display:"flex",gap:12,justifyContent:"space-between",flexWrap:"wrap"}}><div><h2 style={{margin:0,fontSize:17}}>مدیریت مشتریان</h2><p style={{color:"#928cae",fontSize:10}}>جستجو و مدیریت حساب مشتریان</p></div><span style={{color:"#7de0c0",fontSize:12}}>مشتریان: {list.length}</span></header>
 <div style={{display:"flex",gap:9,margin:"14px 0",flexWrap:"wrap"}}><input value={q} onChange={e=>setQ(e.target.value)} placeholder="نام، شناسه، تلفن یا ایمیل" aria-label="جستجوی مشتری" style={{...field,flex:"1 1 220px"}}/><select value={filter} onChange={e=>setFilter(e.target.value)} aria-label="فیلتر وضعیت" style={field}>{["همه","فعال","مسدود"].map(x=><option key={x}>{x}</option>)}</select></div>
 <div style={{overflowX:"auto"}}><table style={{width:"100%",minWidth:700,borderCollapse:"collapse",fontSize:11}}><thead><tr>{["شناسه","نام","تلفن","ایمیل","سفارش","جمع خرید","عضویت","وضعیت"].map(h=><th key={h} style={{padding:11,textAlign:"right",color:"#928cae",borderBottom:"1px solid #39344e"}}>{h}</th>)}</tr></thead><tbody>{list.map(c=><tr key={c.id}>{[c.id,c.name,c.phone,c.email??"—",String(c.orders),money(c.totalSpent),c.joinedAt].map((v,i)=><td key={i} style={{padding:11,borderBottom:"1px solid #302c45",whiteSpace:"nowrap"}}>{v}</td>)}<td style={{padding:9}}><select aria-label={`وضعیت ${c.name}`} value={c.status} onChange={e=>onCustomerStatusChange?.(c.id,e.target.value as Customer["status"])} style={field}>{["فعال","مسدود"].map(x=><option key={x}>{x}</option>)}</select></td></tr>)}</tbody></table></div>
 {list.length===0&&<p style={{padding:18,textAlign:"center",color:"#928cae",fontSize:11}}>مشتری‌ای پیدا نشد.</p>}<p style={{color:"#77718f",fontSize:9,marginTop:12}}>اطلاعات پیش‌فرض نمونه است؛ عملیات تغییر وضعیت با callback به سرویس بیرونی سپرده می‌شود.</p></main>;
}