const { randomUUID } = require("node:crypto");
const database = require("../07-DATABASE/repository");
const { normalizeEmail, hashPassword } = require("../06-MIDDLEWARE/credentials");

async function main() {
  const email = normalizeEmail(process.env.BOOTSTRAP_OWNER_EMAIL);
  const password = process.env.BOOTSTRAP_OWNER_PASSWORD;
  if (!database.isEnabled()) throw new Error("DATABASE_URL is required");
  if (!email || !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) throw new Error("Set a valid BOOTSTRAP_OWNER_EMAIL");
  const credentials = hashPassword(password);
  const existing = await database.findUserByEmail(email);
  if (existing) throw new Error("This email already exists; bootstrap will not overwrite accounts");
  await database.insertUser({
    id: randomUUID(), email, passwordHash: credentials.hash, passwordSalt: credentials.salt,
    role: "owner_admin", storeId: null, active: true,
  });
  console.log("Owner account created for " + email);
  await database.close();
}
main().catch(async error => {
  console.error(error.message);
  try { await database.close(); } catch {}
  process.exitCode = 1;
});
