import crypto from "node:crypto";

function getAdminSecret() {
  return process.env.ADMIN_SECRET || "orchids-residency-dev-secret";
}

export function getAdminEmail() {
  return (process.env.ADMIN_EMAIL || "admin@orchidsresidency.in").trim().toLowerCase();
}

export function getAdminPassword() {
  return process.env.ADMIN_PASSWORD || "orchids-admin";
}

export function createSessionToken(payloadObj) {
  const payload = JSON.stringify({
    ...payloadObj,
    iat: Date.now(),
    exp: Date.now() + 24 * 60 * 60 * 1000,
  });
  const encoded = Buffer.from(payload).toString("base64url");
  const sig = crypto
    .createHmac("sha256", getAdminSecret())
    .update(encoded)
    .digest("base64url");
  return `${encoded}.${sig}`;
}

export function createAdminToken() {
  return createSessionToken({ role: "admin" });
}

export function hashPassword(password) {
  const salt = crypto.randomBytes(16).toString("hex");
  const derived = crypto.scryptSync(password, salt, 64).toString("hex");
  return `${salt}:${derived}`;
}

export function verifyPassword(password, storedHash) {
  const [salt, key] = String(storedHash || "").split(":");
  if (!salt || !key) return false;
  const derived = crypto.scryptSync(password, salt, 64);
  const keyBuf = Buffer.from(key, "hex");
  if (derived.length !== keyBuf.length) return false;
  return crypto.timingSafeEqual(derived, keyBuf);
}

export function verifyAdminToken(token) {
  if (!token || typeof token !== "string" || !token.includes(".")) {
    return false;
  }
  const [encoded, sig] = token.split(".");
  const expectedSig = crypto
    .createHmac("sha256", getAdminSecret())
    .update(encoded)
    .digest("base64url");

  const sigBuf = Buffer.from(sig);
  const expectedBuf = Buffer.from(expectedSig);
  if (sigBuf.length !== expectedBuf.length) {
    return false;
  }
  if (!crypto.timingSafeEqual(sigBuf, expectedBuf)) {
    return false;
  }

  try {
    const payload = JSON.parse(Buffer.from(encoded, "base64url").toString("utf8"));
    return payload.role === "admin" && typeof payload.exp === "number" && payload.exp > Date.now();
  } catch {
    return false;
  }
}

export function requireAdmin(req, res, next) {
  const authHeader = req.headers.authorization || "";
  const bearerToken = authHeader.startsWith("Bearer ") ? authHeader.slice(7).trim() : "";
  const headerKey = req.headers["x-admin-key"];

  if (verifyAdminToken(bearerToken) || (headerKey && headerKey === getAdminPassword())) {
    return next();
  }

  return res.status(401).json({ error: "Unauthorized. Admin authentication required." });
}

