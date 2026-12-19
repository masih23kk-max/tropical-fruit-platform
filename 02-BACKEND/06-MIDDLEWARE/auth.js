const { createHmac, timingSafeEqual } = require("node:crypto");
const database = require("../07-DATABASE/repository");

function unauthorized(res, message = "احراز هویت الزامی است") {
  return res.status(401).json({ error: message });
}

async function authenticate(req, res, next) {
  const secret = process.env.JWT_SECRET;
  if (!secret || secret.length < 32) {
    return res.status(503).json({ error: "احراز هویت در سرور پیکربندی نشده است" });
  }
  const header = req.get("authorization") || "";
  const match = header.match(/^Bearer ([A-Za-z0-9_-]+\.[A-Za-z0-9_-]+\.[A-Za-z0-9_-]+)$/);
  if (!match) return unauthorized(res);

  const token = match[1];
  const [encodedHeader, encodedPayload, encodedSignature] = token.split(".");
  let headerData;
  let claims;
  let signature;
  try {
    headerData = JSON.parse(Buffer.from(encodedHeader, "base64url").toString("utf8"));
    claims = JSON.parse(Buffer.from(encodedPayload, "base64url").toString("utf8"));
    signature = Buffer.from(encodedSignature, "base64url");
  } catch {
    return unauthorized(res, "توکن نامعتبر است");
  }
  if (!headerData || typeof headerData !== "object" || Array.isArray(headerData) ||
      !claims || typeof claims !== "object" || Array.isArray(claims)) {
    return unauthorized(res, "ساختار توکن نامعتبر است");
  }
  if (headerData.alg !== "HS256" || headerData.typ !== "JWT") {
    return unauthorized(res, "الگوریتم توکن معتبر نیست");
  }

  const expected = createHmac("sha256", secret)
    .update(encodedHeader + "." + encodedPayload)
    .digest();
  if (signature.length !== expected.length || !timingSafeEqual(signature, expected)) {
    return unauthorized(res, "امضای توکن معتبر نیست");
  }
  const now = Math.floor(Date.now() / 1000);
  const validRole = claims.role === "owner_admin" || claims.role === "store_admin";
  const validStoreScope = claims.role === "owner_admin"
    ? claims.storeId === undefined
    : typeof claims.storeId === "string" && claims.storeId.trim().length > 0;
  if (!Number.isInteger(claims.exp) || claims.exp <= now ||
      (claims.nbf !== undefined && (!Number.isInteger(claims.nbf) || claims.nbf > now)) ||
      typeof claims.sub !== "string" || !claims.sub.trim() || !validRole || !validStoreScope) {
    return unauthorized(res, "توکن منقضی یا نامعتبر است");
  }
  if (database.isEnabled()) {
    try {
      const account = await database.findUserById(claims.sub);
      if (!account || !account.active || !Number.isInteger(claims.authVersion) || claims.authVersion !== account.authVersion) {
        return unauthorized(res, "حساب غیرفعال است یا توکن اعتبار ندارد");
      }
      if (claims.role !== account.role || (account.storeId || undefined) !== (claims.storeId || undefined)) {
        return unauthorized(res, "مجوزهای توکن با حساب مطابقت ندارد");
      }
    } catch (error) {
      return res.status(503).json({ error: "بررسی حساب کاربری موقتاً در دسترس نیست" });
    }
  }
  req.auth = claims;
  next();
}

function requireRole(...roles) {
  return (req, res, next) => {
    if (!req.auth || !roles.includes(req.auth.role)) {
      return res.status(403).json({ error: "دسترسی به این بخش مجاز نیست" });
    }
    next();
  };
}

function requireStoreScope(req, res, next) {
  if (req.auth.role === "owner_admin") return next();
  if (req.auth.role !== "store_admin" || req.auth.storeId !== req.params.storeId) {
    return res.status(403).json({ error: "دسترسی به این فروشگاه مجاز نیست" });
  }
  next();
}

module.exports = { authenticate, requireRole, requireStoreScope };
