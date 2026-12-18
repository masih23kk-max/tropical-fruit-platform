import React, { useCallback, useEffect, useState } from "react";

type User = { id: string; email: string; role: "owner_admin" | "store_admin"; storeId?: string };
type Store = { id: string; name: string; slug: string; active: boolean; createdAt?: string };
type StoreAdmin = { id: string; email: string; role: string; storeId: string; active: boolean; createdAt?: string };
const API = (import.meta.env.VITE_API_BASE_URL || "http://localhost:4000").replace(/\/$/, "");
const fmt = (n: number) => new Intl.NumberFormat("fa-IR").format(n);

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
`;

export default function App(): React.ReactElement {
  const [token, setToken] = useState("");
  const [user, setUser] = useState<User | null>(null);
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

  const refreshStores = useCallback(async (auth: string) => {
    const data = await call<Store[]>("/api/v1/stores", auth);
    setStores(data);
  }, []);

  useEffect(() => { if (token) refreshStores(token).catch(e => setError(e.message)); }, [token, refreshStores]);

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
  function logout(){setToken("");setUser(null);setStores([]);setAdmins({});setMessage("از پنل خارج شدی.");setError("");}

  return <><style>{css}</style><div className="app"><div className="shell">
    <header className="top"><div className="brand"><div className="logo">🍍</div><div><h1>Tropical Modern</h1><div className="sub">پنل مدیریت پلتفرم میوه‌آرایی · اتصال زنده به API</div></div></div>
      {user&&<div className="row"><span className="muted">{user.email} · مدیر کل</span><button className="btn quiet" onClick={logout}>خروج</button></div>}
    </header>
    {error&&<div className="notice error" role="alert">{error}</div>}{message&&<div className="notice" role="status">{message}</div>}
    {!user?<section className="panel login"><h2 style={{margin:"0 0 8px",fontSize:19}}>ورود مدیر کل</h2><p className="muted">برای مدیریت فروشگاه‌ها و حساب مدیران وارد شوید.</p>
      <form onSubmit={login}><div className="field"><label htmlFor="email">ایمیل</label><input id="email" type="email" autoComplete="username" required value={email} onChange={e=>setEmail(e.target.value)} placeholder="owner@example.com"/></div>
      <div className="field"><label htmlFor="password">گذرواژه</label><input id="password" type="password" autoComplete="current-password" minLength={12} required value={password} onChange={e=>setPassword(e.target.value)} placeholder="حداقل ۱۲ کاراکتر"/></div>
      <button className="btn primary" style={{width:"100%",marginTop:8}} disabled={busy}>{busy?"در حال ورود…":"ورود امن به پنل"}</button></form>
      <div className="notice">حساب مدیر کل با اسکریپت bootstrap در سمت سرور ایجاد می‌شود. هیچ حساب یا رمز پیش‌فرضی در رابط کاربری تعبیه نشده است.</div>
    </section>:user.role!=="owner_admin"?<section className="panel"><h2>دسترسی محدود</h2><p className="muted">این رابط مخصوص مدیر کل پلتفرم است. برای پنل مدیر فروشگاه از محیط مخصوص آن نقش استفاده کنید.</p><button className="btn" onClick={logout}>خروج</button></section>:<>
      <section className="section"><div className="sectionhead"><div><h2>ساخت فروشگاه</h2><p className="muted">ثبت tenant جدید در PostgreSQL</p></div><span className="pill">مدیر کل</span></div>
        <form className="panel row" onSubmit={createStore}><input className="field" style={{margin:0,padding:12,borderRadius:12,border:"1px solid #3b4977",background:"#0d1530",color:"white"}} aria-label="نام فروشگاه" required minLength={2} value={storeName} onChange={e=>setStoreName(e.target.value)} placeholder="نام فروشگاه"/>
          <input style={{margin:0,padding:12,borderRadius:12,border:"1px solid #3b4977",background:"#0d1530",color:"white"}} aria-label="شناسه فروشگاه" required pattern="[a-z0-9-]{2,30}" value={slug} onChange={e=>setSlug(e.target.value)} placeholder="store-slug"/>
          <button className="btn primary" disabled={busy}>ثبت فروشگاه</button></form>
      </section>
      <section className="section"><div className="sectionhead"><div><h2>فروشگاه‌های پلتفرم</h2><p className="muted">نمایش داده‌های واقعی API · {fmt(stores.length)} فروشگاه</p></div><button className="btn" onClick={()=>refreshStores(token)}>به‌روزرسانی</button></div>
        {!stores.length?<div className="panel muted">هنوز فروشگاهی ثبت نشده است.</div>:<div className="grid">{stores.map(store=><article className="panel" key={store.id}>
          <div className="row" style={{justifyContent:"space-between"}}><div className="storeTitle">{store.name}</div><span className={"pill"+(!store.active?" off":"")}>{store.active?"فعال":"غیرفعال"}</span></div>
          <div className="storeMeta">{store.slug} · {store.id}</div>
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
    <footer className="muted" style={{textAlign:"center",padding:"18px 0"}}>Tropical Modern · محیط مدیریت · IRR</footer>
  </div></div></>;
}
