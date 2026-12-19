const express = require("express");
const cors = require("cors");
const helmet = require("helmet");
const rateLimit = require("express-rate-limit");
const { randomUUID } = require("node:crypto");
const { authenticate, requireRole } = require("./06-MIDDLEWARE/auth");
const database = require("./07-DATABASE/repository");
const { normalizeEmail, verifyPassword, issueToken } = require("./06-MIDDLEWARE/credentials");

const app = express();
app.disable("x-powered-by");
app.use(helmet());
app.use(cors({ origin: process.env.CORS_ORIGIN ? process.env.CORS_ORIGIN.split(",").map(origin => origin.trim()).filter(Boolean) : false }));
app.use(express.json({ limit: "64kb" }));
app.use("/api", rateLimit({ windowMs: 60_000, limit: 120, standardHeaders: true, legacyHeaders: false }));

// In-memory fallback is used only when DATABASE_URL is not configured.
const stores = new Map();
const orders = new Map();
const catalog = [
 { id:"pineapple", name:"آناناس", price:350000, unit:"kg", category:"tropical" },
 { id:"mango", name:"انبه", price:420000, unit:"kg", category:"tropical" },
 { id:"banana", name:"موز", price:180000, unit:"kg", category:"tropical" },
 { id:"kiwi", name:"کیوی", price:190000, unit:"kg", category:"seasonal" },
 { id:"strawberry", name:"توت‌فرنگی", price:280000, unit:"kg", category:"seasonal" },
 { id:"grape", name:"انگور", price:240000, unit:"kg", category:"seasonal" },
 { id:"orange", name:"پرتقال", price:160000, unit:"kg", category:"seasonal" },
 { id:"apple", name:"سیب", price:150000, unit:"kg", category:"seasonal" }
];
const containers = [
 {id:"classic",name:"ظرف چوبی کلاسیک",price:450000},
 {id:"glass",name:"ظرف شیشه‌ای مدرن",price:620000},
 {id:"bamboo",name:"ظرف بامبو",price:520000},
 {id:"ceramic",name:"ظرف سرامیکی",price:700000}
];
const decorations = [
 {id:"natural",name:"گل طبیعی",price:50000},
 {id:"ribbon",name:"روبان تزئینی",price:30000},
 {id:"card",name:"کارت تبریک",price:20000},
 {id:"candle",name:"شمع تزئینی",price:15000}
];
const statuses = ["pending","preparing","ready","completed","cancelled"];
const storeCatalogs = new Map();
const defaultCatalog = { fruits: catalog, containers, decorations, currency: "IRR" };
function normalizeCatalogAvailability(value) {
 const result=JSON.parse(JSON.stringify(value));
 for(const group of ["fruits","containers","decorations"]) for(const item of result[group]) if(typeof item.active!=="boolean") item.active=true;
 return result;
}
async function catalogForStore(storeId) {
 const persisted=database.isEnabled() ? await database.getStoreCatalog(storeId) : storeCatalogs.get(storeId);
 return normalizeCatalogAvailability(persisted || defaultCatalog);
}
function canAccessStoreCatalog(req,storeId) {
 return req.auth.role==="owner_admin" || (req.auth.role==="store_admin" && req.auth.storeId===storeId);
}

const error=(res,status,message)=>res.status(status).json({error:message});
function pagination(req) {
 const rawLimit=req.query.limit, rawOffset=req.query.offset;
 const limit=rawLimit===undefined?100:Number(rawLimit);
 const offset=rawOffset===undefined?0:Number(rawOffset);
 if(!Number.isInteger(limit)||limit<1||limit>100||!Number.isInteger(offset)||offset<0||offset>10000000)return null;
 return {limit,offset};
}
app.get("/health",(_req,res)=>res.json({status:"ok",service:"tropical-modern-api",timestamp:new Date().toISOString()}));
app.get("/health/live",(_req,res)=>res.status(200).json({status:"ok",service:"tropical-modern-api"}));
app.get("/health/ready",async (_req,res)=>{
 try {
  if(database.isEnabled())await database.ping();
  res.status(200).json({status:"ready",service:"tropical-modern-api",storage:database.isEnabled()?"postgresql":"in-memory"});
 } catch {
  res.status(503).json({status:"not_ready",service:"tropical-modern-api",storage:"unavailable"});
 }
});
app.get("/api/v1/catalog",(req,res)=>res.json(defaultCatalog));
app.get("/api/v1/public/stores/:slug/catalog", async (req,res)=>{
 const slug=req.params.slug;
 if(!/^[a-z0-9-]{2,30}$/.test(slug))return error(res,400,"شناسه فروشگاه معتبر نیست");
 const store=database.isEnabled() ? await database.findStoreBySlug(slug) : [...stores.values()].find(s=>s.slug===slug&&s.active);
 if(!store)return error(res,404,"فروشگاه فعال یافت نشد");
 res.json({store:{id:store.id,name:store.name,slug:store.slug},catalog:await catalogForStore(store.id)});
});
const publicOrderLimiter=rateLimit({windowMs:60_000,limit:12,standardHeaders:true,legacyHeaders:false,message:{error:"تعداد سفارش‌های ارسالی بیش از حد است؛ یک دقیقه بعد دوباره تلاش کنید"}});

app.get("/api/v1/stores/:storeId/catalog", authenticate, async (req,res)=>{
 const storeId=req.params.storeId;
 if(!canAccessStoreCatalog(req,storeId))return error(res,403,"دسترسی به کاتالوگ این فروشگاه مجاز نیست");
 const exists=database.isEnabled() ? await database.findStore(storeId) : stores.has(storeId);
 if(!exists)return error(res,404,"فروشگاه فعال یافت نشد");
 res.json(await catalogForStore(storeId));
});
app.put("/api/v1/stores/:storeId/catalog/prices", authenticate, async (req,res)=>{
 const storeId=req.params.storeId;
 if(req.auth.role!=="store_admin" || req.auth.storeId!==storeId)return error(res,403,"فقط مدیر همین فروشگاه می‌تواند قیمت‌ها را تغییر دهد");
 const exists=database.isEnabled() ? await database.findStore(storeId) : stores.has(storeId);
 if(!exists)return error(res,404,"فروشگاه فعال یافت نشد");
 const prices=req.body?.prices;
 if(!prices || typeof prices!=="object" || Array.isArray(prices))return error(res,400,"فهرست قیمت معتبر الزامی است");
 const entries=Object.entries(prices);
 if(entries.length<1 || entries.length>30)return error(res,400,"تعداد قیمت‌های ارسالی معتبر نیست");
 const current=await catalogForStore(storeId);
 const groups={fruits:current.fruits,containers:current.containers,decorations:current.decorations};
 for(const [key,value] of entries){
  const [group,id,...extra]=key.split(".");
  const item=groups[group]?.find(entry=>entry.id===id);
  const update=typeof value==="number" ? {price:value} : value;
  if(extra.length || !item || !update || typeof update!=="object" || Array.isArray(update) ||
     !Number.isSafeInteger(update.price) || update.price<1 || update.price>1000000000 ||
     (update.name!==undefined && (typeof update.name!=="string" || update.name.trim().length<1 || update.name.trim().length>100)) ||
     (update.active!==undefined && typeof update.active!=="boolean"))
   return error(res,400,"شناسه، نام، وضعیت یا مبلغ کاتالوگ نامعتبر است");
 }
 for(const [key,value] of entries){const [group,id]=key.split(".");const item=groups[group].find(entry=>entry.id===id);const update=typeof value==="number"?{price:value}:value;item.price=update.price;if(update.name!==undefined)item.name=update.name.trim();if(update.active!==undefined)item.active=update.active;}
 if(database.isEnabled())await database.saveStoreCatalog(storeId,current);else storeCatalogs.set(storeId,current);
 res.json(current);
});
const loginLimiter = rateLimit({ windowMs: 15 * 60_000, limit: 10, standardHeaders: true, legacyHeaders: false, message: { error: "تلاش‌های ورود بیش از حد مجاز است؛ کمی بعد دوباره تلاش کنید" } });
app.post("/api/v1/auth/login", loginLimiter, async (req,res)=>{
 if(!database.isEnabled())return error(res,503,"ورود مدیران نیازمند پیکربندی پایگاه داده است");
 const email=normalizeEmail(req.body?.email), password=req.body?.password;
 if(!email || email.length>254 || typeof password!=="string" || password.length>1024)return error(res,400,"ایمیل و گذرواژه معتبر الزامی است");
 const user=await database.findUserByEmail(email);
 if(!user || !user.active || !verifyPassword(password,user.passwordSalt,user.passwordHash))return error(res,401,"ایمیل یا گذرواژه نادرست است");
 const secret=process.env.JWT_SECRET;
 if(!secret || secret.length<32)return error(res,503,"احراز هویت در سرور پیکربندی نشده است");
 const accessToken=issueToken(user,secret);
 res.json({accessToken,tokenType:"Bearer",expiresIn:28800,user:{id:user.id,email:user.email,role:user.role,...(user.storeId?{storeId:user.storeId}:{})}});
});
app.get("/api/v1/stores", authenticate, requireRole("owner_admin"), async (req,res)=>{
 const persisted=await database.listStores();
 res.json(persisted || [...stores.values()].map(({id,name,slug,active})=>({id,name,slug,active})));
});
app.post("/api/v1/stores", authenticate, requireRole("owner_admin"), async (req,res)=>{
 const {name,slug}=req.body||{};
 if(typeof name!=="string"||name.trim().length<2||typeof slug!=="string"||!/^[a-z0-9-]{2,30}$/.test(slug))return error(res,400,"نام و شناسه معتبر الزامی است");
 const persisted=await database.listStores();
 if((persisted || [...stores.values()]).some(s=>s.slug===slug))return error(res,409,"این شناسه قبلاً ثبت شده است");
 const store={id:randomUUID(),name:name.trim(),slug,active:true,createdAt:new Date().toISOString()};
 if(database.isEnabled()) {
  try { const saved=await database.insertStore(store); return res.status(201).json(saved); }
  catch(err) { if(err.code==="23505")return error(res,409,"این شناسه قبلاً ثبت شده است"); throw err; }
 }
 stores.set(store.id,store);res.status(201).json(store);
});
app.post("/api/v1/auth/password", authenticate, async (req,res)=>{
 if(!database.isEnabled())return error(res,503,"تغییر گذرواژه نیازمند پایگاه داده است");
 const currentPassword=req.body?.currentPassword, newPassword=req.body?.newPassword;
 if(typeof currentPassword!=="string" || typeof newPassword!=="string" || newPassword.length<12 || newPassword.length>1024)return error(res,400,"گذرواژه فعلی و گذرواژه جدید حداقل ۱۲ کاراکتری الزامی است");
 const user=await database.findUserById(req.auth.sub);
 if(!user || !user.active || !verifyPassword(currentPassword,user.passwordSalt,user.passwordHash))return error(res,401,"گذرواژه فعلی نادرست است");
 if(currentPassword===newPassword)return error(res,400,"گذرواژه جدید باید با گذرواژه فعلی متفاوت باشد");
 const secret=process.env.JWT_SECRET;
 if(!secret || secret.length<32)return error(res,503,"احراز هویت در سرور پیکربندی نشده است");
 const credentials=require("./06-MIDDLEWARE/credentials").hashPassword(newPassword);
 const updated=await database.updateUserPassword(user.id,credentials.hash,credentials.salt);
 if(!updated)return error(res,404,"حساب مدیر یافت نشد");
 const accessToken=issueToken(updated,secret);
 res.json({message:"گذرواژه با موفقیت تغییر کرد",accessToken,tokenType:"Bearer",expiresIn:28800});
});
app.get("/api/v1/stores/:storeId/admins", authenticate, requireRole("owner_admin"), async (req,res)=>{
 if(!database.isEnabled())return error(res,503,"فهرست مدیران فروشگاه نیازمند پایگاه داده است");
 const store=await database.findStore(req.params.storeId);
 if(!store)return error(res,404,"فروشگاه فعال یافت نشد");
 res.json(await database.listStoreAdmins(req.params.storeId));
});
app.patch("/api/v1/admins/:userId/active", authenticate, requireRole("owner_admin"), async (req,res)=>{
 if(!database.isEnabled())return error(res,503,"مدیریت حساب‌ها نیازمند پایگاه داده است");
 if(typeof req.body?.active!=="boolean")return error(res,400,"فیلد active باید true یا false باشد");
 const updated=await database.updateUserActive(req.params.userId,req.body.active);
 if(!updated)return error(res,404,"حساب مدیر یافت نشد");
 res.json(updated);
});
app.post("/api/v1/stores/:storeId/admins", authenticate, requireRole("owner_admin"), async (req,res)=>{
 if(!database.isEnabled())return error(res,503,"ساخت حساب مدیر فروشگاه نیازمند پایگاه داده است");
 const email=normalizeEmail(req.body?.email), password=req.body?.password;
 if(!email || email.length>254 || !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email) || typeof password!=="string" || password.length<12 || password.length>1024)return error(res,400,"ایمیل معتبر و گذرواژه حداقل ۱۲ کاراکتری الزامی است");
 const store=await database.findStore(req.params.storeId);
 if(!store)return error(res,404,"فروشگاه فعال یافت نشد");
 if(await database.findUserByEmail(email))return error(res,409,"این ایمیل قبلاً ثبت شده است");
 const credentials=require("./06-MIDDLEWARE/credentials").hashPassword(password);
 let user;
 try { user=await database.insertUser({id:randomUUID(),email,passwordHash:credentials.hash,passwordSalt:credentials.salt,role:"store_admin",storeId:req.params.storeId,active:true}); }
 catch(err) { if(err.code==="23505")return error(res,409,"این ایمیل قبلاً ثبت شده است"); throw err; }
 res.status(201).json(user);
});
app.get("/api/v1/stores/:storeId/orders", authenticate, async (req,res)=>{
 if(req.auth.role!=="owner_admin" && (req.auth.role!=="store_admin" || req.auth.storeId!==req.params.storeId))return error(res,403,"دسترسی به این فروشگاه مجاز نیست");
 const page=pagination(req);if(!page)return error(res,400,"پارامترهای صفحه‌بندی معتبر نیستند (limit: 1..100, offset: 0+)");
 const persisted=await database.listOrders(req.params.storeId,page.limit,page.offset);
 const list=persisted || [...orders.values()].filter(o=>o.storeId===req.params.storeId).sort((a,b)=>b.createdAt.localeCompare(a.createdAt)).slice(page.offset,page.offset+page.limit);
 res.json(list);
});
app.get("/api/v1/stores/:storeId/customers", authenticate, async (req,res)=>{
 if(req.auth.role!=="owner_admin" && (req.auth.role!=="store_admin" || req.auth.storeId!==req.params.storeId))return error(res,403,"دسترسی به مشتریان این فروشگاه مجاز نیست");
 const page=pagination(req);if(!page)return error(res,400,"پارامترهای صفحه‌بندی معتبر نیستند (limit: 1..100, offset: 0+)");
 const persisted=await database.listCustomers(req.params.storeId,page.limit,page.offset);
 if(persisted)return res.json(persisted);
 const grouped=new Map();
 for(const order of orders.values()){
  if(order.storeId!==req.params.storeId || order.status==="cancelled")continue;
  const phone=order.customer.phone;
  const customer=grouped.get(phone)||{name:order.customer.name,phone,orderCount:0,totalSpent:0,lastOrderAt:order.createdAt};
  customer.orderCount+=1;customer.totalSpent+=order.total;
  if(order.createdAt>customer.lastOrderAt){customer.name=order.customer.name;customer.lastOrderAt=order.createdAt;}
  grouped.set(phone,customer);
 }
 res.json([...grouped.values()].sort((a,b)=>b.lastOrderAt.localeCompare(a.lastOrderAt)).slice(page.offset,page.offset+page.limit));
});
app.get("/api/v1/stores/:storeId/reports/sales", authenticate, async (req,res)=>{
 if(req.auth.role!=="owner_admin" && (req.auth.role!=="store_admin" || req.auth.storeId!==req.params.storeId))return error(res,403,"دسترسی به گزارش این فروشگاه مجاز نیست");
 const today=new Date();
 const firstDay=new Date(Date.UTC(today.getUTCFullYear(),today.getUTCMonth(),today.getUTCDate())-6*24*60*60*1000).toISOString().slice(0,10);
 if(database.isEnabled()) {
  const report=await database.getSalesReport(req.params.storeId,firstDay);
  if(report)return res.json(report);
 }
 const list=[...orders.values()].filter(o=>o.storeId===req.params.storeId);
 const counts={pending:0,preparing:0,ready:0,completed:0,cancelled:0};
 let revenue=0;
 const daily=new Map();
 for(const order of list){
  counts[order.status]=(counts[order.status]||0)+1;
  if(order.status==="cancelled")continue;
  revenue+=Number(order.total)||0;
  const day=order.createdAt.slice(0,10);
  if(day>=firstDay)daily.set(day,(daily.get(day)||0)+(Number(order.total)||0));
 }
 const validCount=list.length-counts.cancelled;
 const dailyRevenue=[...daily.entries()].sort(([a],[b])=>a.localeCompare(b)).map(([date,total])=>({date,total}));
 res.json({orderCount:list.length,activeOrderCount:validCount,cancelledOrderCount:counts.cancelled,revenue,averageOrderValue:validCount?Math.round(revenue/validCount):0,statusCounts:counts,dailyRevenue});
});
app.post("/api/v1/orders", authenticate, async (req,res)=>{
 const {storeId,customer,items,containerId,decorationIds=[],quantity=1,note=""}=req.body||{};
 if(typeof storeId!=="string"||storeId.trim().length<1||storeId.length>64)return error(res,400,"شناسه فروشگاه معتبر الزامی است");
 const storeExists=database.isEnabled() ? await database.findStore(storeId) : stores.has(storeId);
 if(!storeExists)return error(res,404,"فروشگاه یافت نشد");
 if(req.auth.role!=="owner_admin" && (req.auth.role!=="store_admin" || req.auth.storeId!==storeId))return error(res,403,"دسترسی ثبت سفارش در این فروشگاه مجاز نیست");
 if(!customer||typeof customer.phone!=="string")return error(res,400,"شماره تماس مشتری الزامی است");
 const customerName=typeof customer.name==="string"&&customer.name.trim().length?customer.name.trim().slice(0,120):"عضو باشگاه", customerPhone=customer.phone.trim().replace(/[۰-۹]/g,d=>String("۰۱۲۳۴۵۶۷۸۹".indexOf(d))).replace(/[٠-٩]/g,d=>String("٠١٢٣٤٥٦٧٨٩".indexOf(d))).replace(/[\s()-]/g,"");
 if(customerPhone.length<7||customerPhone.length>30||!/^[0-9۰-۹٠-٩+()\-\s]+$/.test(customerPhone))return error(res,400,"شماره تماس مشتری معتبر نیست");
 if(!Array.isArray(decorationIds)||decorationIds.length>10||new Set(decorationIds).size!==decorationIds.length)return error(res,400,"فهرست تزئینات معتبر نیست یا شامل گزینه تکراری است");
 if(typeof note!=="string"||note.length>500)return error(res,400,"یادداشت سفارش حداکثر ۵۰۰ کاراکتر است");
 if(!Array.isArray(items)||items.length<1||items.length>20)return error(res,400,"حداقل یک و حداکثر ۲۰ آیتم میوه انتخاب کنید");
 if(!Number.isInteger(quantity)||quantity<1||quantity>10)return error(res,400,"تعداد سفارش باید بین ۱ تا ۱۰ باشد");
 const storeCatalog=await catalogForStore(storeId);
 const container=storeCatalog.containers.find(c=>c.id===containerId && c.active!==false);if(!container)return error(res,400,"ظرف انتخابی معتبر نیست یا غیرفعال است");
 let subtotal=container.price;
 const normalized=[];
 for(const item of items){
  if(!item || typeof item!=="object" || Array.isArray(item))return error(res,400,"ساختار آیتم سفارش معتبر نیست");
  const fruit=storeCatalog.fruits.find(f=>f.id===item.fruitId && f.active!==false);
  if(!fruit||!Number.isInteger(item.grams)||item.grams<50||item.grams>5000)return error(res,400,"آیتم میوه یا وزن معتبر نیست");
  const price=Math.round(fruit.price*item.grams/1000);subtotal+=price;normalized.push({fruitId:fruit.id,name:fruit.name,grams:item.grams,price});
 }
 for(const id of decorationIds){const d=storeCatalog.decorations.find(x=>x.id===id && x.active!==false);if(!d)return error(res,400,"تزئین انتخابی معتبر نیست یا غیرفعال است");subtotal+=d.price}
 const order={id:randomUUID(),code:"TM-"+randomUUID().replace(/-/g,"").slice(0,12).toUpperCase(),storeId,customer:{name:customerName,phone:customerPhone},items:normalized,container,decorationIds,note,quantity,total:subtotal*quantity,status:"pending",createdAt:new Date().toISOString()};
 if(database.isEnabled()) { await database.insertOrder(order); return res.status(201).json(order); }
 orders.set(order.id,order);res.status(201).json(order);
});
app.post("/api/v1/public/orders", publicOrderLimiter, async (req,res)=>{
 const {storeSlug,customer,items,containerId,decorationIds=[],quantity=1,note=""}=req.body||{};
 let storeId;
 if(typeof storeSlug!=="string"||!/^[a-z0-9-]{2,30}$/.test(storeSlug))return error(res,400,"شناسه فروشگاه معتبر الزامی است");
 const store=database.isEnabled() ? await database.findStoreBySlug(storeSlug) : [...stores.values()].find(s=>s.slug===storeSlug&&s.active);
 storeId=store?.id;
 const storeExists=Boolean(store);
 if(!storeExists)return error(res,404,"فروشگاه یافت نشد");
 if(!customer||typeof customer.phone!=="string")return error(res,400,"شماره تماس مشتری الزامی است");
 const customerName=typeof customer.name==="string"&&customer.name.trim().length?customer.name.trim().slice(0,120):"عضو باشگاه", customerPhone=customer.phone.trim().replace(/[۰-۹]/g,d=>String("۰۱۲۳۴۵۶۷۸۹".indexOf(d))).replace(/[٠-٩]/g,d=>String("٠١٢٣٤٥٦٧٨٩".indexOf(d))).replace(/[\s()-]/g,"");
 if(customerPhone.length<7||customerPhone.length>30||!/^[0-9۰-۹٠-٩+()\-\s]+$/.test(customerPhone))return error(res,400,"شماره تماس مشتری معتبر نیست");
 if(!Array.isArray(decorationIds)||decorationIds.length>10||new Set(decorationIds).size!==decorationIds.length)return error(res,400,"فهرست تزئینات معتبر نیست یا شامل گزینه تکراری است");
 if(typeof note!=="string"||note.length>500)return error(res,400,"یادداشت سفارش حداکثر ۵۰۰ کاراکتر است");
 if(!Array.isArray(items)||items.length<1||items.length>20)return error(res,400,"حداقل یک و حداکثر ۲۰ آیتم میوه انتخاب کنید");
 if(!Number.isInteger(quantity)||quantity<1||quantity>10)return error(res,400,"تعداد سفارش باید بین ۱ تا ۱۰ باشد");
 const storeCatalog=await catalogForStore(storeId);
 const container=storeCatalog.containers.find(c=>c.id===containerId && c.active!==false);if(!container)return error(res,400,"ظرف انتخابی معتبر نیست یا غیرفعال است");
 let subtotal=container.price;
 const normalized=[];
 for(const item of items){
  if(!item || typeof item!=="object" || Array.isArray(item))return error(res,400,"ساختار آیتم سفارش معتبر نیست");
  const fruit=storeCatalog.fruits.find(f=>f.id===item.fruitId && f.active!==false);
  if(!fruit||!Number.isInteger(item.grams)||item.grams<50||item.grams>5000)return error(res,400,"آیتم میوه یا وزن معتبر نیست");
  const price=Math.round(fruit.price*item.grams/1000);subtotal+=price;normalized.push({fruitId:fruit.id,name:fruit.name,grams:item.grams,price});
 }
 for(const id of decorationIds){const d=storeCatalog.decorations.find(x=>x.id===id && x.active!==false);if(!d)return error(res,400,"تزئین انتخابی معتبر نیست یا غیرفعال است");subtotal+=d.price}
 const order={id:randomUUID(),code:"TM-"+randomUUID().replace(/-/g,"").slice(0,12).toUpperCase(),storeId,customer:{name:customerName,phone:customerPhone},items:normalized,container,decorationIds,note,quantity,total:subtotal*quantity,status:"pending",createdAt:new Date().toISOString()};
 if(database.isEnabled()) { await database.insertOrder(order); return res.status(201).json(order); }
 orders.set(order.id,order);res.status(201).json(order);
});
app.patch("/api/v1/orders/:orderId/status", authenticate, async (req,res)=>{
 const order=database.isEnabled() ? await database.findOrder(req.params.orderId) : orders.get(req.params.orderId);if(!order)return error(res,404,"سفارش یافت نشد");
 if(req.auth.role!=="owner_admin" && (req.auth.role!=="store_admin" || req.auth.storeId!==order.storeId))return error(res,403,"دسترسی به این سفارش مجاز نیست");
 const {status}=req.body||{};if(!statuses.includes(status))return error(res,400,"وضعیت سفارش نامعتبر است");
 const allowed={pending:["preparing","cancelled"],preparing:["ready","cancelled"],ready:["completed"],completed:[],cancelled:[]};
 if(!allowed[order.status]?.includes(status))return error(res,409,"تغییر وضعیت مجاز نیست");
 const previousStatus=order.status;
 order.status=status;order.updatedAt=new Date().toISOString();
 if(database.isEnabled()) {
  const saved=await database.updateOrderStatus(order,previousStatus);
  if(!saved)return error(res,409,"سفارش هم‌زمان تغییر کرده است؛ وضعیت را دوباره بررسی کنید");
  return res.json(saved);
 }
 res.json(order);
});
app.use((err,_req,res,_next)=>{
 if(err?.type==="entity.parse.failed"||err?.status===400)return res.status(400).json({error:"بدنه درخواست JSON معتبر نیست"});
 if(err?.type==="entity.too.large"||err?.status===413)return res.status(413).json({error:"حجم درخواست بیش از حد مجاز است"});
 console.error("Unhandled API error", { name: typeof err?.name==="string" ? err.name : "Error", code: typeof err?.code==="string" && /^[A-Z0-9_]{1,32}$/.test(err.code) ? err.code : undefined });
 res.status(500).json({error:"خطای داخلی سرور"});
});
function assertProductionConfiguration(env = process.env) {
 if (env.NODE_ENV !== "production") return;
 if (!(env.DATABASE_URL || "").startsWith("postgres://") && !(env.DATABASE_URL || "").startsWith("postgresql://")) {
  throw new Error("Production requires DATABASE_URL using postgres:// or postgresql://");
 }
 if (typeof env.JWT_SECRET !== "string" || env.JWT_SECRET.length < 32) {
  throw new Error("Production requires JWT_SECRET of at least 32 characters");
 }
 const origins = (env.CORS_ORIGIN || "").split(",").map(origin => origin.trim());
 if (!origins.length || origins.some(origin => !origin || origin === "*")) {
  throw new Error("Production requires explicit trusted CORS_ORIGIN values; wildcard is forbidden");
 }
 for (const origin of origins) {
  let parsed;
  try { parsed = new URL(origin); }
  catch { throw new Error("Production CORS_ORIGIN contains an invalid origin"); }
  if (!["http:", "https:"].includes(parsed.protocol) || parsed.origin !== origin || parsed.username || parsed.password ||
      parsed.pathname !== "/" || parsed.search || parsed.hash) {
   throw new Error("Production CORS_ORIGIN values must be valid HTTP(S) origins without paths or credentials");
  }
 }
 const poolMax = env.DB_POOL_MAX === undefined || env.DB_POOL_MAX === "" ? 10 : Number(env.DB_POOL_MAX);
 if (!Number.isInteger(poolMax) || poolMax < 1 || poolMax > 50) {
  throw new Error("Production DB_POOL_MAX must be an integer between 1 and 50");
 }
 if (!["true", "false"].includes(env.DATABASE_SSL || "false")) {
  throw new Error("Production DATABASE_SSL must be true or false");
 }
 if (env.DATABASE_SSL_CA_FILE && env.DATABASE_SSL !== "true") {
  throw new Error("Production DATABASE_SSL_CA_FILE requires DATABASE_SSL=true");
 }
 if (env.DATABASE_SSL_CA_FILE) {
  const fs = require("node:fs");
  try {
   if (!fs.statSync(env.DATABASE_SSL_CA_FILE).isFile()) throw new Error("not a file");
   fs.accessSync(env.DATABASE_SSL_CA_FILE, fs.constants.R_OK);
  } catch {
   throw new Error("Production DATABASE_SSL_CA_FILE must be a readable file");
  }
 }
}

const port=Number(process.env.PORT||4000);
if (require.main === module) {
 try { assertProductionConfiguration(); }
 catch (error) {
  console.error("Production configuration invalid: " + error.message);
  process.exitCode = 1;
  return;
 }
 const server = app.listen(port,()=>console.log("Tropical Modern API listening on "+port));
 let shuttingDown = false;
 async function shutdown(signal) {
  if (shuttingDown) return;
  shuttingDown = true;
  console.log("Received "+signal+"; shutting down gracefully");
  server.close(async (error) => {
   if (error) {
    console.error("HTTP server shutdown failed");
    process.exitCode = 1;
   }
   try { await database.close(); }
   catch { console.error("Database pool shutdown failed"); process.exitCode = 1; }
  });
  // Avoid hanging indefinitely if a client keeps an HTTP connection open.
  setTimeout(() => { console.error("Graceful shutdown timed out"); process.exit(1); }, 25_000).unref();
 }
 process.on("SIGTERM", () => shutdown("SIGTERM"));
 process.on("SIGINT", () => shutdown("SIGINT"));
}

app.assertProductionConfiguration = assertProductionConfiguration;
module.exports = app;
