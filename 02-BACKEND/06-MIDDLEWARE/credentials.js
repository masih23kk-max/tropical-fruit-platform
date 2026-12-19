const { randomBytes, scryptSync, timingSafeEqual, createHmac } = require("node:crypto");

const SCRYPT_BYTES = 64;
const SCRYPT_OPTIONS = { N: 16384, r: 8, p: 1, maxmem: 64 * 1024 * 1024 };

function normalizeEmail(email) {
  return typeof email === "string" ? email.trim().toLowerCase() : "";
}

function hashPassword(password, salt = randomBytes(16).toString("hex")) {
  if (typeof password !== "string" || password.length < 12 || password.length > 1024) {
    throw new Error("Password must contain 12–1024 characters");
  }
  return { salt, hash: scryptSync(password, salt, SCRYPT_BYTES, SCRYPT_OPTIONS).toString("hex") };
}

function verifyPassword(password, salt, storedHash) {
  if (typeof password !== "string" || typeof salt !== "string" || typeof storedHash !== "string") return false;
  try {
    const actual = scryptSync(password, salt, SCRYPT_BYTES, SCRYPT_OPTIONS);
    const expected = Buffer.from(storedHash, "hex");
    return expected.length === actual.length && timingSafeEqual(actual, expected);
  } catch {
    return false;
  }
}

function issueToken(user, secret, expiresInSeconds = 8 * 60 * 60) {
  if (typeof secret !== "string" || secret.length < 32) throw new Error("JWT_SECRET must be at least 32 characters");
  const now = Math.floor(Date.now() / 1000);
  const header = Buffer.from(JSON.stringify({ alg: "HS256", typ: "JWT" })).toString("base64url");
  const payload = Buffer.from(JSON.stringify({
    sub: user.id, email: user.email, role: user.role, authVersion: Number.isInteger(user.authVersion) ? user.authVersion : 0,
    ...(user.storeId ? { storeId: user.storeId } : {}),
    iat: now, exp: now + expiresInSeconds,
  })).toString("base64url");
  const signature = createHmac("sha256", secret).update(header + "." + payload).digest("base64url");
  return header + "." + payload + "." + signature;
}

module.exports = { normalizeEmail, hashPassword, verifyPassword, issueToken };
