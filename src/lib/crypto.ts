import { createCipheriv, createDecipheriv, createHash, randomBytes } from "crypto";

// AES-256-GCM for secrets at rest (Plaid access tokens). The key comes from TOKEN_ENCRYPTION_KEY,
// or falls back to AUTH_SECRET. Rotating either one makes saved tokens unreadable: reconnect the banks.
function key() {
  const raw = process.env.TOKEN_ENCRYPTION_KEY || process.env.AUTH_SECRET;
  if (!raw) throw new Error("Set TOKEN_ENCRYPTION_KEY (or AUTH_SECRET) to store bank tokens.");
  return createHash("sha256").update(raw).digest();
}

export function encrypt(plain: string) {
  const iv = randomBytes(12);
  const c = createCipheriv("aes-256-gcm", key(), iv);
  const data = Buffer.concat([c.update(plain, "utf8"), c.final()]);
  return ["v1", iv.toString("base64"), c.getAuthTag().toString("base64"), data.toString("base64")].join(".");
}

export function decrypt(box: string) {
  const [v, iv, tag, data] = box.split(".");
  if (v !== "v1" || !iv || !tag || !data) throw new Error("Unreadable token");
  const d = createDecipheriv("aes-256-gcm", key(), Buffer.from(iv, "base64"));
  d.setAuthTag(Buffer.from(tag, "base64"));
  return Buffer.concat([d.update(Buffer.from(data, "base64")), d.final()]).toString("utf8");
}

export const sha = (s: string) => createHash("sha256").update(s).digest("hex").slice(0, 32);
