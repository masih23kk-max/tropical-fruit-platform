import React, { useCallback, useEffect, useState } from "react";
import QRCode from "qrcode";

type User = { id: string; email: string; role: "owner_admin" | "store_admin"; storeId?: string };
type Store = { id: string; name: string; slug: string; active: boolean; createdAt?: string };
type StoreAdmin = { id: string; email: string; role: string; storeId: string; active: boolean; createdAt?: string };
type Fruit = { id:string; name:string; price:number; unit:string; category:string; active?:boolean };
type Container = { id:string; name:string; price:number; active?:boolean };
type Decoration = { id:string; name:string; price:number; active?:boolean };
type Catalog = { fruits:Fruit[]; containers:Container[]; decorations:Decoration[]; currency:string };
type Customer = {name:string;phone:string;orderCount:number;totalSpent:number|string;lastOrderAt:string};
type SalesReport = {orderCount:number;activeOrderCount:number;cancelledOrderCount:number;revenue:number;averageOrderValue:number;statusCounts:Record<Order["status"],number>;dailyRevenue:{date:string;total:number}[]};
type Order = { id:string; code:string; storeId:string; customer:{name:string;phone:string}; items:{fruitId:string;name:string;grams:number;price:number}[]; container:Container; decorationIds:string[]; note:string; quantity:number; total:number; status:"pending"|"preparing"|"ready"|"completed"|"cancelled"; createdAt:string };
const API = (import.meta.env.VITE_API_BASE_URL || (import.meta.env.DEV ? "http://localhost:4000" : "")).replace(/\/$/, "");
const fmt = (n: number) => new Intl.NumberFormat("fa-IR").format(n);

function QrImage({ value, label }: { value: string; label: string }) {
  const [src, setSrc] = useState("");
  useEffect(() => {
    let active = true;
    QRCode.toDataURL(value, { width: 160, margin: 1, errorCorrectionLevel: "M" })
      .then(dataUrl => { if (active) setSrc(dataUrl); })
      .catch(() => { if (active) setSrc(""); });
    return () => { active = false; };
  }, [value]);
  return src ? <img src={src} alt={"QR " + label} width={160} height={160} style={{ maxWidth: "100%", background: "white", padding: 6, borderRadius: 8 }} /> : <div role="img" aria-label={"در حال تولید QR " + label} style={{ width: 160, height: 160, maxWidth: "100%", display: "grid", placeItems: "center", background: "white", color: "#183a2e", borderRadius: 8, fontSize: 11 }}>در حال تولید QR…</div>;
}

async function call<T>(path: string, token?: string, init: RequestInit = {}): Promise<T> {
  const response = await fetch(API + path, {
    ...init,
    headers: {
      "Content-Type": "application/json",
      ...(token ? { Authorization: "Bearer " + token } : {}),
      ...(init.headers || {}),
    },
  });
  const payload = await response.json().catch(() => ({}));
  if (!response.ok) throw new Error(payload.error || "خطا در ارتباط با سرور");
  return payload as T;
}

const css = `
*{box-sizing:border-box}body{margin:0;background:#0b1024;color:#f5f4ff;font-family:Tahoma,Arial,sans-serif}
button,input{font:inherit}button{cursor:pointer} .app{min-height:100vh;background:radial-gradient(ellipse at 80% -15%,#40327a 0,transparent 42%),radial-gradient(ellipse at 0% 90%,#124c4a 0,transparent 32%),#0b1024;padding:24px}
.shell{max-width:1280px;margin:auto}.top{display:flex;align-items:center;justify-content:space-between;gap:14px;flex-wrap:wrap;margin-bottom:24px}
.brand{display:flex;align-items:center;gap:12px}.logo{display:grid;place-items:center;width:48px;height:48px;border-radius:16px;background:linear-gradient(135deg,#45e0a4,#f8bd4c);font-size:25px;box-shadow:0 10px 28px #0005}
h1{font-size:23px;margin:0}.sub{color:#a7b0d1;font-size:12px;margin-top:7px}.panel{background:linear-gradient(145deg,#19234aee,#111a38ee);border:1px solid #344477;border-radius:22px;padding:22px;box-shadow:0 20px 50px #0002}
.login{max-width:480px;margin:7vh auto}.field{display:grid;gap:8px;margin:16px 0}.field label{font-size:12px;color:#c0c8e5}.field input{width:100%;padding:13px;border-radius:12px;border:1px solid #3b4977;background:#0d1530;color:white;outline:none}.field input:focus{border-color:#9b82ff}
.btn{border:1px solid #435181;background:#25335f;color:#f8f7ff;border-radius:12px;padding:11px 15px;font-size:12px;font-weight:700}.primary{background:linear-gradient(110deg,#8058f4,#4d39bb);border:0}.quiet{background:transparent}.danger{color:#ffb1b1;border-color:#804b64}.btn:disabled{opacity:.55;cursor:not-allowed}
.notice{padding:12px 14px;border-radius:12px;background:#ffffff0b;border:1px solid #ffffff1a;color:#cbd4f5;font-size:12px;margin:12px 0}.notice.error{background:#ff565610;border-color:#ff565644;color:#ffc0c0}
.grid{display:grid;grid-template-columns:repeat(auto-fit,minmax(280px,1fr));gap:16px}.section{margin:22px 0}.sectionhead{display:flex;justify-content:space-between;align-items:center;gap:12px;flex-wrap:wrap;margin-bottom:14px}.sectionhead h2{font-size:17px;margin:0}.muted{color:#a7b0d1;font-size:11px}.row{display:flex;gap:10px;align-items:center;flex-wrap:wrap}.row input{flex:1;min-width:120px}.pill{display:inline-block;padding:6px 9px;border-radius:8px;font-size:11px;background:#35dba41a;color:#7ce6bc}.pill.off{background:#ffb45c1a;color:#ffc88c}.storeTitle{font-size:16px;font-weight:800}.storeMeta{color:#a7b0d1;font-size:11px;word-break:break-all;margin:8px 0 14px}.admin{display:flex;justify-content:space-between;align-items:center;gap:10px;padding:10px 0;border-top:1px solid #ffffff12}.adminEmail{font-size:12px;word-break:break-word}.small{padding:7px 9px;font-size:10px}.split{display:grid;grid-template-columns:1fr 1fr;gap:10px}.section .panel{min-width:0}.orderCard{border:1px solid #344477;border-radius:16px;padding:16px;background:#ffffff06}.orderMeta{display:flex;justify-content:space-between;align-items:center;gap:12px;flex-wrap:wrap;margin-bottom:12px}.orderCode{font-size:14px;font-weight:800}.orderLines{color:#cbd4f5;font-size:12px;line-height:2}.orderTotal{font-size:15px;font-weight:800;color:#7ce6bc}.status.pending{background:#ffbd5b20;color:#ffd18d}.status.preparing{background:#9b82ff20;color:#c5b6ff}.status.ready{background:#35dba420;color:#7ce6bc}.status.completed{background:#ffffff12;color:#cbd4f5}.status.cancelled{background:#ff565620;color:#ffb1b1}
@media(max-width:600px){.app{padding:13px}.panel{padding:17px}h1{font-size:19px}.split{grid-template-columns:1fr}}
@media print{body{background:#fff!important;color:#000!important}.app{padding:0!important;background:#fff!important}.shell>:not(.printReceipt){display:none!important}.printReceipt{display:block!important;color:#000!important;background:#fff!important;padding:20px!important;max-width:76mm;margin:0 auto;font-family:Tahoma,Arial,sans-serif}.printReceipt *{color:#000!important}.printReceipt hr{border:0;border-top:1px dashed #555;margin:12px 0}}
.printReceipt{display:none}
`;

export default function App(): React.ReactElement {
  const [token, setToken] = useState<string>(() => {
    try { return window.sessionStorage.getItem("tropical.accessToken") || ""; }
    catch { return ""; }
  });
  const [user, setUser] = useState<User | null>(() => {
    try {
      const raw = window.sessionStorage.getItem("tropical.user");
      if (!raw) return null;
      const parsed = JSON.parse(raw) as User;
      if (!parsed || typeof parsed.id !== "string" || typeof parsed.email !== "string" ||
          (parsed.role !== "owner_admin" && parsed.role !== "store_admin") ||
          (parsed.role === "store_admin" && typeof parsed.storeId !== "string")) return null;
      return parsed;
    } catch { return null; }
  });
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [stores, setStores] = useState<Store[]>([]);
  const [admins, setAdmins] = useState<Record<string, StoreAdmin[]>>({});
  const [storeName, setStoreName] = useState("");
  const [slug, setSlug] = useState("");
  const [adminEmail, setAdminEmail] = useState<Record<string, string>>({});
  const [adminPassword, setAdminPassword] = useState<Record<string, string>>({});
  const [busy, setBusy] = useState(false);
  const [message, setMessage] = useState("");
  const [error, setError] = useState("");
  const [catalog, setCatalog] = useState<Catalog|null>(null);
  const [draftPrices, setDraftPrices] = useState<Record<string,string>>({});
  const [draftNames, setDraftNames] = useState<Record<string,string>>({});
  const [draftActive, setDraftActive] = useState<Record<string,boolean>>({});
  const [orders, setOrders] = useState<Order[]>([]);
  const [salesReport, setSalesReport] = useState<SalesReport|null>(null);
  const [orderSearch, setOrderSearch] = useState("");
  const [orderStatusFilter, setOrderStatusFilter] = useState<"all"|Order["status"]>("all");
  const [customers, setCustomers] = useState<Customer[]>([]);
  const [ordersHasMore, setOrdersHasMore] = useState(false);
  const [customersHasMore, setCustomersHasMore] = useState(false);
  const [customerName, setCustomerName] = useState("");
  const [customerPhone, setCustomerPhone] = useState("");
  const [selectedFruits, setSelectedFruits] = useState<Record<string,number>>({});
  const [containerId, setContainerId] = useState("classic");
  const [decorationIds, setDecorationIds] = useState<string[]>([]);
  const [orderQuantity, setOrderQuantity] = useState(1);
  const [orderNote, setOrderNote] = useState("");
  const [currentPassword, setCurrentPassword] = useState("");
  const [newPassword, setNewPassword] = useState("");
  const [confirmPassword, setConfirmPassword] = useState("");

  useEffect(() => {
    try {
      if (token && user) {
        window.sessionStorage.setItem("tropical.accessToken", token);
        window.sessionStorage.setItem("tropical.user", JSON.stringify(user));
      } else {
        window.sessionStorage.removeItem("tropical.accessToken");
        window.sessionStorage.removeItem("tropical.user");
      }
    } catch {
      // Storage may be disabled; authentication remains available for this in-memory session.
    }
  }, [token, user]);

  const refreshStores = useCallback(async (auth: string) => {
    const data = await call<Store[]>("/api/v1/stores", auth);
    setStores(data);
  }, []);

  useEffect(() => { if (token && user?.role === "owner_admin") refreshStores(token).catch(e => setError(e.message)); }, [token, user, refreshStores]);
  useEffect(() => { if (user?.role === "store_admin" && user.storeId) call<Catalog>(`/api/v1/stores/${user.storeId}/catalog`,token).then(data=>{setCatalog(data);setDraftPrices(Object.fromEntries([...data.fruits.map(x=>["fruits."+x.id,String(x.price)]),...data.containers.map(x=>["containers."+x.id,String(x.price)]),...data.decorations.map(x=>["decorations."+x.id,String(x.price)])]));setDraftNames(Object.fromEntries([...data.fruits.map(x=>["fruits."+x.id,x.name]),...data.containers.map(x=>["containers."+x.id,x.name]),...data.decorations.map(x=>["decorations."+x.id,x.name])]));
setDraftActive(Object.fromEntries([...data.fruits.map(x=>["fruits."+x.id,x.active!==false]),...data.containers.map(x=>["containers."+x.id,x.active!==false]),...data.decorations.map(x=>["decorations."+x.id,x.active!==false])]));}).catch(e => setError(e.message)); }, [user,token]);
  const refreshCustomers = useCallback(async (auth:string, storeId:string) => {
    const data=await call<Customer[]>(`/api/v1/stores/${storeId}/customers?limit=100&offset=0`,auth);setCustomers(data);setCustomersHasMore(data.length===100);
  }, []);
  const refreshOrders = useCallback(async (auth:string, storeId:string) => {
    const data=await call<Order[]>(`/api/v1/stores/${storeId}/orders?limit=100&offset=0`,auth);setOrders(data);setOrdersHasMore(data.length===100);
  }, []);
  const loadMoreCustomers = useCallback(async () => {
    if(!token || !user?.storeId || !customersHasMore || busy)return;
    setBusy(true);setError("");
    try {const data=await call<Customer[]>(`/api/v1/stores/${user.storeId}/customers?limit=100&offset=${customers.length}`,token);setCustomers(previous=>[...previous,...data]);setCustomersHasMore(data.length===100);}
    catch(e){setError(e instanceof Error?e.message:"بارگذاری مشتریان بیشتر ناموفق بود");}
    finally{setBusy(false);}
  },[token,user,customersHasMore,busy,customers.length]);
  const loadMoreOrders = useCallback(async () => {
    if(!token || !user?.storeId || !ordersHasMore || busy)return;
    setBusy(true);setError("");
    try {const data=await call<Order[]>(`/api/v1/stores/${user.storeId}/orders?limit=100&offset=${orders.length}`,token);setOrders(previous=>[...previous,...data]);setOrdersHasMore(data.length===100);}
    catch(e){setError(e instanceof Error?e.message:"بارگذاری سفارش‌های بیشتر ناموفق بود");}
    finally{setBusy(false);}
  },[token,user,ordersHasMore,busy,orders.length]);
  const refreshSalesReport = useCallback(async (auth:string,storeId:string) => {
    const data=await call<SalesReport>(`/api/v1/stores/${storeId}/reports/sales`,auth);setSalesReport(data);
  }, []);
  useEffect(() => { if(token && user?.role==="store_admin" && user.storeId) { refreshOrders(token,user.storeId).catch(e=>setError(e.message)); refreshCustomers(token,user.storeId).catch(e=>setError(e.message)); refreshSalesReport(token,user.storeId).catch(e=>setError(e.message)); } }, [token,user,refreshOrders,refreshCustomers,refreshSalesReport]);
  const orderTotal = catalog ? ((catalog.containers.find(x=>x.id===containerId)?.price||0)
    + Object.entries(selectedFruits).reduce((sum,[fruitId,grams])=>sum+(catalog.fruits.find(f=>f.id===fruitId)?.price||0)*grams/1000,0)
    + decorationIds.reduce((sum,id)=>sum+(catalog.decorations.find(d=>d.id===id)?.price||0),0))*orderQuantity : 0;
  async function saveCatalogPrices(e:React.FormEvent) {
    e.preventDefault(); if(!user?.storeId || !catalog)return;
    const prices=Object.fromEntries(Object.entries(draftPrices).map(([key,value])=>[key,{price:Number(value),name:(draftNames[key]||"").trim(),active:draftActive[key]!==false}]));
    if(Object.entries(prices).some(([key,value])=>!Number.isSafeInteger(value.price)||value.price<1||value.price>1000000000||value.name.length<1||value.name.length>100)){setError("نام هر محصول باید ۱ تا ۱۰۰ نویسه و قیمت باید عدد صحیح بین ۱ تا یک میلیارد ریال باشد.");return;}
    setBusy(true);setError("");setMessage("");
    try {
      const updated=await call<Catalog>(`/api/v1/stores/${user.storeId}/catalog/prices`,token,{method:"PUT",body:JSON.stringify({prices})});
      setCatalog(updated);
      setDraftPrices(Object.fromEntries([...updated.fruits.map(x=>["fruits."+x.id,String(x.price)]),...updated.containers.map(x=>["containers."+x.id,String(x.price)]),...updated.decorations.map(x=>["decorations."+x.id,String(x.price)])]));
      setDraftNames(Object.fromEntries([...updated.fruits.map(x=>["fruits."+x.id,x.name]),...updated.containers.map(x=>["containers."+x.id,x.name]),...updated.decorations.map(x=>["decorations."+x.id,x.name])])); 
      setDraftActive(Object.fromEntries([...updated.fruits.map(x=>["fruits."+x.id,x.active!==false]),...updated.containers.map(x=>["containers."+x.id,x.active!==false]),...updated.decorations.map(x=>["decorations."+x.id,x.active!==false])])); 
      setMessage("نام، قیمت و وضعیت کاتالوگ فروشگاه ذخیره شد.");
    }catch(e){setError(e instanceof Error?e.message:"ذخیره کاتالوگ ناموفق بود");}
    finally{setBusy(false);}
  }
  async function submitOrder(e:React.FormEvent) {
    e.preventDefault(); if(!user?.storeId) return; setBusy(true);setError("");setMessage("");
    try {
      const items=Object.entries(selectedFruits).filter(([,grams])=>grams>0).map(([fruitId,grams])=>({fruitId,grams}));
      const created=await call<Order>("/api/v1/orders",token,{method:"POST",body:JSON.stringify({storeId:user.storeId,customer:{name:customerName,phone:customerPhone},items,containerId,decorationIds,quantity:orderQuantity,note:orderNote})});
      setCustomerName("");setCustomerPhone("");setSelectedFruits({});setDecorationIds([]);setOrderQuantity(1);setOrderNote("");
      setMessage(`سفارش ${created.code} با موفقیت ثبت شد.`);
      try {
        await Promise.all([refreshOrders(token,user.storeId),refreshCustomers(token,user.storeId),refreshSalesReport(token,user.storeId)]);
      } catch {
        setError(`سفارش ${created.code} ثبت شد، اما تازه‌سازی فهرست سفارش‌ها یا گزارش‌ها ناموفق بود. از ثبت دوباره سفارش خودداری کنید.`);
      }
    } catch(e){setError(e instanceof Error?e.message:"ثبت سفارش ناموفق بود");}
    finally{setBusy(false);}
  }
  function printReceipt(order:Order) {
    const popup=window.open("","_blank","width=420,height=700");
    if(!popup){setError("پنجره چاپ باز نشد؛ اجازه بازشدن پنجره جدید را در مرورگر فعال کنید.");return;}
    const escapeHtml=(value:string)=>value.replace(/[&<>"']/g,char=>({"&":"&amp;","<":"&lt;",">":"&gt;",'"':"&quot;","'":"&#39;"}[char]||char));
    const lines=order.items.map(item=>`<div>${escapeHtml(item.name)} — ${fmt(item.grams)} گرم — ${fmt(item.price)} ریال</div>`).join("");
    const decorations=order.decorationIds.map(id=>escapeHtml(catalog?.decorations.find(d=>d.id===id)?.name||id)).join("، ")||"بدون تزئین";
    popup.document.open();
    popup.document.write(`<!doctype html><html lang="fa" dir="rtl"><head><meta charset="utf-8"><title>رسید ${escapeHtml(order.code)}</title><style>body{font-family:Tahoma,Arial,sans-serif;padding:16px;font-size:12px;line-height:2}h2{text-align:center;font-size:18px}header{text-align:center}hr{border:0;border-top:1px dashed #555;margin:12px 0}.total{font-weight:bold;font-size:16px}.small{font-size:10px}</style></head><body><header><h2>Tropical Modern</h2><div>رسید سفارش حضوری</div></header><hr><div><b>کد سفارش:</b> ${escapeHtml(order.code)}</div><div><b>تاریخ:</b> ${new Date(order.createdAt).toLocaleString("fa-IR")}</div><div><b>مشتری:</b> ${escapeHtml(order.customer.name)}</div><div><b>تلفن:</b> ${escapeHtml(order.customer.phone)}</div><hr><b>اقلام سفارش</b>${lines}<div>ظرف: ${escapeHtml(order.container.name)} — ${fmt(order.container.price)} ریال</div><div>تزئینات: ${decorations}</div><div>تعداد سبد: ${fmt(order.quantity)}</div>${order.note?`<div>یادداشت: ${escapeHtml(order.note)}</div>`:""}<hr><div class="total">مبلغ نهایی: ${fmt(order.total)} ریال</div><hr><div class="small" style="text-align:center">از خرید شما سپاسگزاریم.</div></body></html>`);
    popup.onload=()=>{popup.focus();popup.onafterprint=()=>popup.close();popup.print();};
    popup.document.close();
  }

  async function changeOrderStatus(order:Order,status:Order["status"]) {
    setBusy(true);setError("");setMessage("");
    try { await call<Order>(`/api/v1/orders/${order.id}/status`,token,{method:"PATCH",body:JSON.stringify({status})}); if(user?.storeId){await refreshOrders(token,user.storeId);await refreshSalesReport(token,user.storeId);}setMessage("وضعیت سفارش به‌روزرسانی شد.");}
    catch(e){setError(e instanceof Error?e.message:"تغییر وضعیت ناموفق بود");}
    finally{setBusy(false);}
  }

  async function login(e: React.FormEvent) {
    e.preventDefault(); setBusy(true); setError(""); setMessage("");
    try {
      const result = await call<{accessToken:string;user:User}>("/api/v1/auth/login", undefined, {method:"POST",body:JSON.stringify({email,password})});
      setToken(result.accessToken); setUser(result.user); setPassword(""); setMessage("ورود با موفقیت انجام شد.");
    } catch (e) { setError(e instanceof Error ? e.message : "ورود ناموفق بود"); }
    finally { setBusy(false); }
  }
  async function createStore(e: React.FormEvent) {
    e.preventDefault(); setBusy(true); setError(""); setMessage("");
    try {
      await call<Store>("/api/v1/stores",token,{method:"POST",body:JSON.stringify({name:storeName,slug})});
      setStoreName("");setSlug("");await refreshStores(token);setMessage("فروشگاه جدید ثبت شد.");
    } catch(e) {setError(e instanceof Error?e.message:"ساخت فروشگاه ناموفق بود");}
    finally{setBusy(false);}
  }
  async function loadAdmins(storeId:string) {
    setError("");
    try {const result=await call<StoreAdmin[]>(`/api/v1/stores/${storeId}/admins`,token);setAdmins(prev=>({...prev,[storeId]:result}));}
    catch(e){setError(e instanceof Error?e.message:"دریافت مدیران ناموفق بود");}
  }
  async function createAdmin(storeId:string,e:React.FormEvent) {
    e.preventDefault();setBusy(true);setError("");setMessage("");
    try {
      await call<StoreAdmin>(`/api/v1/stores/${storeId}/admins`,token,{method:"POST",body:JSON.stringify({email:adminEmail[storeId],password:adminPassword[storeId]})});
      setAdminEmail(prev=>({...prev,[storeId]:""}));setAdminPassword(prev=>({...prev,[storeId]:""}));
      await loadAdmins(storeId);setMessage("حساب مدیر فروشگاه ایجاد شد.");
    } catch(e){setError(e instanceof Error?e.message:"ساخت حساب ناموفق بود");}
    finally{setBusy(false);}
  }
  async function toggleAdmin(admin:StoreAdmin) {
    setBusy(true);setError("");setMessage("");
    try {
      await call<StoreAdmin>(`/api/v1/admins/${admin.id}/active`,token,{method:"PATCH",body:JSON.stringify({active:!admin.active})});
      await loadAdmins(admin.storeId);setMessage(admin.active?"حساب مدیر غیرفعال شد.":"حساب مدیر فعال شد.");
    }catch(e){setError(e instanceof Error?e.message:"تغییر وضعیت ناموفق بود");}
    finally{setBusy(false);}
  }
  function logout(){setToken("");setUser(null);setEmail("");setPassword("");setStores([]);setStoreName("");setSlug("");setAdmins({});setAdminEmail({});setAdminPassword({});setOrders([]);setOrdersHasMore(false);setCustomers([]);setCustomersHasMore(false);setSalesReport(null);setCatalog(null);setDraftPrices({});setDraftNames({});setDraftActive({});setOrderSearch("");setOrderStatusFilter("all");setSelectedFruits({});setContainerId("classic");setDecorationIds([]);setOrderQuantity(1);setOrderNote("");setCustomerName("");setCustomerPhone("");setCurrentPassword("");setNewPassword("");setConfirmPassword("");setBusy(false);setMessage("از پنل خارج شدی.");setError("");}
  async function changePassword(e:React.FormEvent) {
    e.preventDefault(); if(newPassword!==confirmPassword){setError("گذرواژه جدید و تکرار آن یکسان نیستند.");return;}
    setBusy(true);setError("");setMessage("");
    try {const result=await call<{accessToken:string;message:string}>("/api/v1/auth/password",token,{method:"POST",body:JSON.stringify({currentPassword,newPassword})});setToken(result.accessToken);setCurrentPassword("");setNewPassword("");setConfirmPassword("");setMessage(result.message);}
    catch(e){setError(e instanceof Error?e.message:"تغییر گذرواژه ناموفق بود");}
    finally{setBusy(false);}
  }

  return <><style>{css}</style><div className="app"><div className="shell">
    <header className="top"><div className="brand"><div className="logo">🍍</div><div><h1>Tropical Modern</h1><div className="sub">پنل مدیریت پلتفرم میوه‌آرایی · اتصال زنده به API</div></div></div>
      {user&&<div className="row"><span className="muted">{user.email} · {user.role==="owner_admin"?"مدیر کل":"مدیر فروشگاه"}</span><button className="btn quiet" onClick={logout}>خروج</button></div>}
    </header>
    {error&&<div className="notice error" role="alert">{error}</div>}{message&&<div className="notice" role="status">{message}</div>}
    {!user?<section className="panel login"><h2 style={{margin:"0 0 8px",fontSize:19}}>ورود مدیر سیستم</h2><p className="muted">ورود امن برای مدیر کل پلتفرم یا مدیر مجموعه فروشگاهی؛ مشتریان برای ثبت سفارش حضوری حساب کاربری ندارند.</p>
      <form onSubmit={login}><div className="field"><label htmlFor="email">ایمیل</label><input id="email" type="email" autoComplete="username" required value={email} onChange={e=>setEmail(e.target.value)} placeholder="owner@example.com"/></div>
      <div className="field"><label htmlFor="password">گذرواژه</label><input id="password" type="password" autoComplete="current-password" minLength={12} required value={password} onChange={e=>setPassword(e.target.value)} placeholder="حداقل ۱۲ کاراکتر"/></div>
      <button className="btn primary" style={{width:"100%",marginTop:8}} disabled={busy}>{busy?"در حال ورود…":"ورود امن به پنل"}</button></form>
      <div className="notice">حساب مدیر کل با اسکریپت bootstrap در سمت سرور ایجاد می‌شود. هیچ حساب یا رمز پیش‌فرضی در رابط کاربری تعبیه نشده است.</div>
    </section>:user.role!=="owner_admin"?<><section className="section"><div className="sectionhead"><div><h2>صندوق فروشگاه</h2><p className="muted">ثبت سفارش حضوری · نام و تلفن مشتری برای باشگاه مشتریان و پیگیری</p></div><span className="pill">مدیر فروشگاه</span></div>
      {!catalog?<div className="panel muted">در حال دریافت فهرست محصولات…</div>:<form className="posGrid" onSubmit={submitOrder}>
        <div className="panel"><h3 style={{marginTop:0}}>انتخاب میوه و وزن</h3><div className="fruitList">{catalog.fruits.filter(fruit=>fruit.active!==false).map(fruit=><div className="fruitChoice" key={fruit.id}><label style={{display:"flex",gap:9,alignItems:"center",flex:1}}><input type="checkbox" checked={!!selectedFruits[fruit.id]} onChange={e=>setSelectedFruits(p=>({...p,[fruit.id]:e.target.checked?(p[fruit.id]||250):0}))}/><span><b>{fruit.name}</b><div className="muted">{fmt(fruit.price)} ریال / کیلو</div></span></label>{!!selectedFruits[fruit.id]&&<input aria-label={"وزن "+fruit.name+" به گرم"} type="number" min={50} max={5000} step={50} required value={selectedFruits[fruit.id]} onChange={e=>setSelectedFruits(p=>({...p,[fruit.id]:Number(e.target.value)}))}/>}</div>)}</div>
        <div className="field"><label>نوع ظرف</label><select className="selectField" value={containerId} onChange={e=>setContainerId(e.target.value)}>{catalog.containers.filter(x=>x.active!==false).map(x=><option key={x.id} value={x.id}>{x.name} · {fmt(x.price)} ریال</option>)}</select></div>
        <div className="field"><label>تزئینات</label><div className="checkrow">{catalog.decorations.filter(d=>d.active!==false).map(d=><label key={d.id}><input type="checkbox" checked={decorationIds.includes(d.id)} onChange={e=>setDecorationIds(p=>e.target.checked?[...p,d.id]:p.filter(id=>id!==d.id))}/>{d.name} · {fmt(d.price)}</label>)}</div></div></div>
        <div className="panel"><h3 style={{marginTop:0}}>اطلاعات مشتری و سفارش</h3><div className="field"><label>نام مشتری</label><input required minLength={2} maxLength={120} value={customerName} onChange={e=>setCustomerName(e.target.value)} placeholder="نام و نام خانوادگی"/></div>
        <div className="field"><label>شماره تلفن</label><input required type="tel" inputMode="tel" minLength={7} maxLength={30} pattern="[0-9۰-۹٠-٩+()\\-\\s]{7,30}" title="شماره شامل ۷ تا ۳۰ رقم یا علامت‌های مجاز تلفن باشد" autoComplete="off" value={customerPhone} onChange={e=>setCustomerPhone(e.target.value)} placeholder="09…"/></div>
        <div className="field"><label>تعداد سبد مشابه</label><input type="number" min={1} max={10} required value={orderQuantity} onChange={e=>setOrderQuantity(Number(e.target.value))}/></div>
        <div className="field"><label>یادداشت سفارش</label><input maxLength={500} value={orderNote} onChange={e=>setOrderNote(e.target.value)} placeholder="پیام کارت یا توضیحات"/></div>
        <div className="notice">مبلغ نهایی با قیمت‌های معتبر سمت سرور محاسبه می‌شود.</div><div className="summaryTotal">{fmt(Math.round(orderTotal))} ریال</div>
        <button className="btn primary" style={{width:"100%",marginTop:14}} disabled={busy||!Object.values(selectedFruits).some(g=>g>=50)}>{busy?"در حال ثبت…":"ثبت سفارش در صندوق"}</button></div>
      </form>}</section>
      {catalog&&<section className="section"><div className="sectionhead"><div><h2>مدیریت کاتالوگ و قیمت‌ها</h2><p className="muted">قیمت‌های مختص همین فروشگاه · مبالغ به ریال · قیمت سفارش از سرور اعتبارسنجی می‌شود</p></div></div>
        <form className="grid" onSubmit={saveCatalogPrices}>
          {[{title:"میوه‌ها",group:"fruits",items:catalog.fruits},{title:"ظرف‌ها",group:"containers",items:catalog.containers},{title:"تزئینات",group:"decorations",items:catalog.decorations}].map(section=><article className="panel" key={section.group}><h3 style={{marginTop:0}}>{section.title}</h3>
            {section.items.map(item=><div key={item.id} style={{display:"grid",gridTemplateColumns:"minmax(0,1fr) minmax(100px,130px) auto",gap:9,alignItems:"center",padding:"8px 0",borderBottom:"1px solid #ffffff12"}}>
              <input aria-label={"نام "+item.name} value={draftNames[section.group+"."+item.id]||""} maxLength={100} required onChange={e=>setDraftNames(p=>({...p,[section.group+"."+item.id]:e.target.value}))} style={{width:"100%",minWidth:0,padding:10,borderRadius:10,border:"1px solid #3b4977",background:"#0d1530",color:"white"}}/>
              <input aria-label={"قیمت "+item.name} type="number" min={1} max={1000000000} step={1} required value={draftPrices[section.group+"."+item.id]||""} onChange={e=>setDraftPrices(p=>({...p,[section.group+"."+item.id]:e.target.value}))} style={{width:"100%",padding:10,borderRadius:10,border:"1px solid #3b4977",background:"#0d1530",color:"white"}}/>
              <label style={{display:"flex",alignItems:"center",gap:5,fontSize:10,whiteSpace:"nowrap"}}><input type="checkbox" checked={draftActive[section.group+"."+item.id]!==false} onChange={e=>setDraftActive(p=>({...p,[section.group+"."+item.id]:e.target.checked}))}/>{draftActive[section.group+"."+item.id]!==false?"فعال":"غیرفعال"}</label>
            </div>)}
          </article>)}
          <div className="panel" style={{gridColumn:"1 / -1"}}><button className="btn primary" disabled={busy} style={{width:"100%"}}>{busy?"در حال ذخیره…":"ذخیره قیمت‌های فروشگاه"}</button></div>
        </form>
      </section>}
      <section className="section"><div className="sectionhead"><div><h2>گزارش فروش</h2><p className="muted">گزارش تجمیعی سمت سرور · سفارش‌های لغوشده در مبلغ فروش محاسبه نمی‌شوند</p></div><button className="btn" onClick={()=>user?.storeId&&refreshSalesReport(token,user.storeId)}>به‌روزرسانی گزارش</button></div><div className="grid"><article className="panel"><div className="muted">فروش ثبت‌شده</div><div className="summaryTotal">{fmt(salesReport?.revenue??0)} ریال</div></article><article className="panel"><div className="muted">سفارش‌های غیرلغوشده</div><div className="summaryTotal">{fmt(salesReport?.activeOrderCount??0)}</div></article><article className="panel"><div className="muted">میانگین مبلغ سفارش</div><div className="summaryTotal">{fmt(salesReport?.averageOrderValue??0)} ریال</div></article><article className="panel"><div className="muted">سفارش‌های لغوشده</div><div className="summaryTotal">{fmt(salesReport?.cancelledOrderCount??0)}</div></article></div><div className="panel" style={{marginTop:14}}><h3 style={{marginTop:0}}>فروش روزانه · ۷ روز اخیر</h3>{!salesReport?.dailyRevenue.length?<p className="muted">داده‌ای برای نمودار موجود نیست.</p>:<div style={{display:"grid",gap:10}}>{salesReport.dailyRevenue.map(day=><div key={day.date} style={{display:"grid",gridTemplateColumns:"95px 1fr auto",gap:10,alignItems:"center"}}><span className="muted">{new Date(day.date+"T12:00:00").toLocaleDateString("fa-IR")}</span><div style={{height:12,background:"#ffffff12",borderRadius:8,overflow:"hidden"}}><div style={{height:"100%",width:((day.total/Math.max(...salesReport.dailyRevenue.map(x=>x.total),1))*100)+"%",background:"linear-gradient(90deg,#45e0a4,#8058f4)",borderRadius:8}}/></div><b style={{fontSize:11}}>{fmt(day.total)} ریال</b></div>)}</div>}</div></section>
      <section className="section"><div className="sectionhead"><div><h2>باشگاه مشتریان</h2><p className="muted">مشتریان بر اساس شماره تماس · بدون حساب کاربری · {fmt(customers.length)} عضو بارگذاری‌شده</p></div><button className="btn" onClick={()=>user?.storeId&&refreshCustomers(token,user.storeId)}>به‌روزرسانی</button></div>{!customers.length?<div className="panel muted">هنوز مشتری ثبت‌شده‌ای وجود ندارد.</div>:<div className="grid">{customers.map(customer=><article className="panel" key={customer.phone}><div className="storeTitle">{customer.name}</div><div className="storeMeta">{customer.phone}</div><div className="row" style={{justifyContent:"space-between"}}><span className="pill">{fmt(customer.orderCount)} سفارش</span><span className="orderTotal">{fmt(Number(customer.totalSpent))} ریال</span></div><p className="muted">آخرین سفارش: {new Date(customer.lastOrderAt).toLocaleDateString("fa-IR")}</p></article>)}</div>}{customersHasMore&&<div style={{textAlign:"center",marginTop:14}}><button className="btn" disabled={busy} onClick={()=>void loadMoreCustomers()}>{busy?"در حال دریافت…":"بارگذاری مشتریان بیشتر"}</button></div>}</section>
<section className="section"><div className="sectionhead"><div><h2>سفارش‌های فروشگاه</h2><p className="muted">پیگیری مراحل آماده‌سازی · {fmt(orders.length)} سفارش بارگذاری‌شده</p></div><button className="btn" onClick={()=>user?.storeId&&refreshOrders(token,user.storeId)}>به‌روزرسانی</button></div><div className="panel row" style={{marginBottom:14}}><input aria-label="جستجوی سفارش" value={orderSearch} onChange={e=>setOrderSearch(e.target.value)} placeholder="جستجو در سفارش‌های بارگذاری‌شده: کد، نام یا شماره مشتری" style={{padding:12,borderRadius:12,border:"1px solid #3b4977",background:"#0d1530",color:"white"}}/><select aria-label="فیلتر وضعیت سفارش" className="selectField" value={orderStatusFilter} onChange={e=>setOrderStatusFilter(e.target.value as typeof orderStatusFilter)}><option value="all">همه وضعیت‌ها</option><option value="pending">در انتظار</option><option value="preparing">در حال آماده‌سازی</option><option value="ready">آماده تحویل</option><option value="completed">تحویل‌شده</option><option value="cancelled">لغوشده</option></select></div>
      {!orders.length?<div className="panel muted">هنوز سفارشی ثبت نشده است.</div>:<div className="grid">{[...orders].filter(order=>(orderStatusFilter==="all"||order.status===orderStatusFilter)&&(!orderSearch.trim()||[order.code,order.customer.name,order.customer.phone].some(value=>value.toLocaleLowerCase().includes(orderSearch.trim().toLocaleLowerCase())))).sort((a,b)=>b.createdAt.localeCompare(a.createdAt)).map(order=><article className="orderCard" key={order.id}><div className="orderMeta"><span className="orderCode">{order.code}</span><span className={"pill status "+order.status}>{({pending:"در انتظار",preparing:"در حال آماده‌سازی",ready:"آماده تحویل",completed:"تحویل‌شده",cancelled:"لغو"})[order.status]}</span></div>
      <div className="orderLines"><b>{order.customer.name}</b> · {order.customer.phone}<br/>{order.items.map((item,i)=><div key={i}>{item.name} · {fmt(item.grams)} گرم</div>)}{order.container.name}<br/>تزئینات: {order.decorationIds.map(id=>catalog?.decorations.find(d=>d.id===id)?.name||id).join("، ")||"بدون تزئین"}{order.note&&<><br/>یادداشت: {order.note}</>}</div><div className="orderMeta" style={{marginTop:12}}><span className="muted">تعداد: {fmt(order.quantity)}</span><span className="orderTotal">{fmt(order.total)} ریال</span></div>
      <div className="orderActions"><button className="btn small" onClick={()=>printReceipt(order)}>چاپ رسید</button>{order.status==="pending"&&<><button className="btn primary small" disabled={busy} onClick={()=>changeOrderStatus(order,"preparing")}>شروع آماده‌سازی</button><button className="btn danger small" disabled={busy} onClick={()=>changeOrderStatus(order,"cancelled")}>لغو</button></>}{order.status==="preparing"&&<><button className="btn primary small" disabled={busy} onClick={()=>changeOrderStatus(order,"ready")}>آماده تحویل</button><button className="btn danger small" disabled={busy} onClick={()=>changeOrderStatus(order,"cancelled")}>لغو</button></>}{order.status==="ready"&&<><a className="btn primary small" href={"tel:"+order.customer.phone} title="تماس تلفنی با مشتری برای اطلاع از آماده بودن سفارش">تماس با مشتری برای تحویل</a><button className="btn primary small" disabled={busy} onClick={()=>changeOrderStatus(order,"completed")}>ثبت تحویل</button></>}</div></article>)}</div>}{ordersHasMore&&<div style={{textAlign:"center",marginTop:14}}><button className="btn" disabled={busy} onClick={()=>void loadMoreOrders()}>{busy?"در حال دریافت…":"بارگذاری سفارش‌های بیشتر"}</button></div>}</section><button className="btn quiet" onClick={logout}>خروج</button></>:<>
      <section className="section"><div className="sectionhead"><div><h2>ساخت فروشگاه</h2><p className="muted">ثبت tenant جدید در PostgreSQL</p></div><span className="pill">مدیر کل</span></div>
        <form className="panel row" onSubmit={createStore}><input className="field" style={{margin:0,padding:12,borderRadius:12,border:"1px solid #3b4977",background:"#0d1530",color:"white"}} aria-label="نام فروشگاه" required minLength={2} value={storeName} onChange={e=>setStoreName(e.target.value)} placeholder="نام فروشگاه"/>
          <input style={{margin:0,padding:12,borderRadius:12,border:"1px solid #3b4977",background:"#0d1530",color:"white"}} aria-label="شناسه فروشگاه" required pattern="[a-z0-9-]{2,30}" value={slug} onChange={e=>setSlug(e.target.value)} placeholder="store-slug"/>
          <button className="btn primary" disabled={busy}>ثبت فروشگاه</button></form>
      </section>
      <section className="section"><div className="sectionhead"><div><h2>فروشگاه‌های پلتفرم</h2><p className="muted">نمایش داده‌های واقعی API · {fmt(stores.length)} فروشگاه</p></div><button className="btn" onClick={()=>refreshStores(token)}>به‌روزرسانی</button></div>
        {!stores.length?<div className="panel muted">هنوز فروشگاهی ثبت نشده است.</div>:<div className="grid">{stores.map(store=><article className="panel" key={store.id}>
          <div className="row" style={{justifyContent:"space-between"}}><div className="storeTitle">{store.name}</div><span className={"pill"+(!store.active?" off":"")}>{store.active?"فعال":"غیرفعال"}</span></div>
          <div className="storeMeta">{store.slug} · {store.id}</div>
          <div className="panel" style={{margin:"12px 0",padding:14,background:"#0d1530"}}><div style={{fontWeight:800,fontSize:12,marginBottom:10}}>لینک سفارش مشتری و کیوسک · QR</div><div className="grid" style={{gridTemplateColumns:"repeat(auto-fit,minmax(150px,1fr))",gap:12}}>{([{label:"سفارش با QR",path:"/order/"+store.slug},{label:"کیوسک فروشگاه",path:"/kiosk/"+store.slug}]).map(entry=><div key={entry.path} style={{textAlign:"center",padding:10,border:"1px solid #344477",borderRadius:12}}><QrImage value={window.location.origin + entry.path} label={entry.label} /><div style={{fontSize:11,fontWeight:700,margin:"8px 0"}}>{entry.label}</div><a className="btn small" href={entry.path} target="_blank" rel="noopener noreferrer">بازکردن صفحه</a><div className="storeMeta" style={{fontSize:10,marginTop:8}}>{window.location.origin+entry.path}</div></div>)}</div><p className="muted" style={{marginBottom:0}}>برای اسکن با موبایل، این پنل را با آدرس قابل دسترس در شبکه یا دامنه‌ی سایت باز کنید؛ QR بر اساس همان آدرس ساخته می‌شود.</p></div>
          <div className="row"><button className="btn small" onClick={()=>loadAdmins(store.id)}>مشاهده مدیران</button></div>
          {admins[store.id]&&<div style={{marginTop:12}}><div className="muted" style={{marginBottom:8}}>مدیران فروشگاه · {fmt(admins[store.id].length)}</div>
            {admins[store.id].map(admin=><div className="admin" key={admin.id}><span className="adminEmail">{admin.email} <span className={"pill"+(!admin.active?" off":"")}>{admin.active?"فعال":"غیرفعال"}</span></span><button className={"btn small"+(!admin.active?" primary":" danger")} disabled={busy} onClick={()=>toggleAdmin(admin)}>{admin.active?"غیرفعال‌سازی":"فعال‌سازی"}</button></div>)}
            <form onSubmit={e=>createAdmin(store.id,e)} style={{marginTop:12}}><div className="field"><label>ایمیل مدیر جدید</label><input type="email" required value={adminEmail[store.id]||""} onChange={e=>setAdminEmail(p=>({...p,[store.id]:e.target.value}))} placeholder="manager@example.com"/></div>
              <div className="field"><label>گذرواژه اولیه (حداقل ۱۲ کاراکتر)</label><input type="password" minLength={12} maxLength={1024} required value={adminPassword[store.id]||""} onChange={e=>setAdminPassword(p=>({...p,[store.id]:e.target.value}))}/></div>
              <button className="btn primary" disabled={busy}>ساخت مدیر فروشگاه</button></form>
          </div>}
        </article>)}</div>}
      </section>
    </>}
    {user&&<section className="section"><div className="sectionhead"><div><h2>امنیت حساب مدیر</h2><p className="muted">تغییر گذرواژه ورود به پنل</p></div></div><form className="panel" onSubmit={changePassword}><div className="grid"><div className="field"><label htmlFor="currentPassword">گذرواژه فعلی</label><input id="currentPassword" type="password" autoComplete="current-password" minLength={12} maxLength={1024} required value={currentPassword} onChange={e=>setCurrentPassword(e.target.value)}/></div><div className="field"><label htmlFor="newPassword">گذرواژه جدید (حداقل ۱۲ کاراکتر)</label><input id="newPassword" type="password" autoComplete="new-password" minLength={12} maxLength={1024} required value={newPassword} onChange={e=>setNewPassword(e.target.value)}/></div><div className="field"><label htmlFor="confirmPassword">تکرار گذرواژه جدید</label><input id="confirmPassword" type="password" autoComplete="new-password" minLength={12} maxLength={1024} required value={confirmPassword} onChange={e=>setConfirmPassword(e.target.value)}/></div></div><button className="btn primary" disabled={busy}>تغییر گذرواژه</button></form></section>}
    <footer className="muted" style={{textAlign:"center",padding:"18px 0"}}>Tropical Modern · محیط مدیریت · IRR</footer>
  </div></div></>;
}
