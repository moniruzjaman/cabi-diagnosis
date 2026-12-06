/**
 * Anonymous-first CABI profile API.
 *
 * A permanent device key is stored locally by the PWA. It does not expire
 * between visits. A high-entropy recovery code links additional devices.
 * No Google account, email permission, password, or recurring login is needed.
 */
import crypto from "crypto";
import { handleCORSPreflight, setCORSHeaders } from "./_lib/cors.js";
import { getTursoClient, ensureSchema, hasTurso } from "./_lib/turso.js";
import { createRateLimiter } from "./_lib/rateLimit.js";

const limiter = createRateLimiter({ windowMs: 60_000, maxRequests: 12 });
const hash = (value) => crypto.createHash("sha256").update(String(value)).digest("hex");
const newDeviceToken = () => crypto.randomBytes(32).toString("base64url");
const newRecoveryCode = () => crypto.randomBytes(24).toString("base64url").toUpperCase();
const clean = (value, max = 120) => (typeof value === "string" ? value.trim().slice(0, max) : "");

function bearer(req) {
  const value = req.headers.authorization || "";
  return value.startsWith("Bearer ") ? value.slice(7).trim() : "";
}

function publicProfile(row) {
  return {
    id: row.public_id,
    name: row.display_name,
    role: row.role || "farmer",
    district: row.district || "",
    phone: row.phone || "",
    email: row.email || "",
    createdAt: row.created_at,
    updatedAt: row.updated_at,
    lastSeenAt: row.last_seen_at,
  };
}

async function getDevice(req, db) {
  const token = bearer(req);
  if (!token || token.length < 32) return null;
  const result = await db.execute({
    sql: `SELECT u.* , d.id AS device_id
          FROM cabi_user_devices d
          JOIN cabi_users u ON u.id = d.user_id
          WHERE d.token_hash = ? AND d.revoked_at IS NULL
          LIMIT 1`,
    args: [hash(token)],
  });
  if (!result.rows[0]) return null;
  await db.execute({
    sql: "UPDATE cabi_user_devices SET last_seen_at = ? WHERE id = ?",
    args: [new Date().toISOString(), result.rows[0].device_id],
  });
  await db.execute({
    sql: "UPDATE cabi_users SET last_seen_at = ? WHERE id = ?",
    args: [new Date().toISOString(), result.rows[0].id],
  });
  return result.rows[0];
}

function issueDeviceToken() {
  return newDeviceToken();
}

export default async function handler(req, res) {
  if (handleCORSPreflight(req, res, "GET, POST, PATCH, OPTIONS")) return;
  setCORSHeaders(req, res, "GET, POST, PATCH, OPTIONS");
  res.setHeader("Cache-Control", "no-store");

  if (!["GET", "POST", "PATCH"].includes(req.method)) {
    return res.status(405).json({ error: "Method not allowed" });
  }
  if (limiter(req, res)) return;
  if (!hasTurso()) {
    return res
      .status(503)
      .json({ error: "Profile sync is temporarily unavailable. You can still use diagnosis offline." });
  }

  try {
    await ensureSchema();
    const db = getTursoClient();
    if (!db) return res.status(503).json({ error: "Database unavailable" });

    if (req.method === "POST") {
      const body = req.body && typeof req.body === "object" ? req.body : {};
      const action = body.action;

      if (action === "create") {
        const name = clean(body.name, 100);
        if (!name) return res.status(400).json({ error: "Name is required" });
        const role = ["farmer", "extension", "student", "researcher", "other"].includes(body.role)
          ? body.role
          : "farmer";
        const district = clean(body.district, 100);
        const phone = clean(body.phone, 32);
        const email = clean(body.email, 160).toLowerCase();
        const publicId = `CABI-${crypto.randomBytes(5).toString("hex").toUpperCase()}`;
        const recoveryCode = newRecoveryCode();
        const token = issueDeviceToken();
        const now = new Date().toISOString();

        const created = await db.execute({
          sql: `INSERT INTO cabi_users
                (public_id, display_name, role, district, phone, email, recovery_code_hash, created_at, updated_at, last_seen_at)
                VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?)
                RETURNING id, public_id, display_name, role, district, phone, email, created_at, updated_at, last_seen_at`,
          args: [publicId, name, role, district, phone, email, hash(recoveryCode), now, now, now],
        });
        const user = created.rows[0];
        await db.execute({
          sql: `INSERT INTO cabi_user_devices (user_id, token_hash, device_label, created_at, last_seen_at)
                VALUES (?, ?, ?, ?, ?)`,
          args: [user.id, hash(token), clean(body.deviceLabel, 100) || "This device", now, now],
        });
        return res.status(201).json({
          user: publicProfile(user),
          deviceToken: token,
          recoveryCode,
          recoveryCodeShownOnce: true,
        });
      }

      if (action === "link") {
        const publicId = clean(body.userId, 32).toUpperCase();
        const recoveryCode = clean(body.recoveryCode, 100).replace(/\s+/g, "").toUpperCase();
        if (!publicId || !recoveryCode)
          return res.status(400).json({ error: "CABI ID and recovery code are required" });
        const result = await db.execute({
          sql: "SELECT * FROM cabi_users WHERE public_id = ? LIMIT 1",
          args: [publicId],
        });
        const user = result.rows[0];
        const suppliedHash = hash(recoveryCode);
        if (
          !user ||
          !crypto.timingSafeEqual(Buffer.from(user.recovery_code_hash, "hex"), Buffer.from(suppliedHash, "hex"))
        ) {
          return res.status(401).json({ error: "CABI ID or recovery code is incorrect" });
        }
        const token = issueDeviceToken();
        const now = new Date().toISOString();
        await db.execute({
          sql: `INSERT INTO cabi_user_devices (user_id, token_hash, device_label, created_at, last_seen_at)
                VALUES (?, ?, ?, ?, ?)`,
          args: [user.id, hash(token), clean(body.deviceLabel, 100) || "Another device", now, now],
        });
        await db.execute({ sql: "UPDATE cabi_users SET last_seen_at = ? WHERE id = ?", args: [now, user.id] });
        return res.status(200).json({ user: publicProfile(user), deviceToken: token });
      }

      return res.status(400).json({ error: "Unknown profile action" });
    }

    const device = await getDevice(req, db);
    if (!device) return res.status(401).json({ error: "This device is not linked to a CABI profile" });

    if (req.method === "GET") {
      return res.status(200).json({ user: publicProfile(device) });
    }

    const body = req.body && typeof req.body === "object" ? req.body : {};
    const name = clean(body.name, 100);
    if (!name) return res.status(400).json({ error: "Name is required" });
    const role = ["farmer", "extension", "student", "researcher", "other"].includes(body.role) ? body.role : "farmer";
    const now = new Date().toISOString();
    await db.execute({
      sql: `UPDATE cabi_users
            SET display_name = ?, role = ?, district = ?, phone = ?, email = ?, updated_at = ?, last_seen_at = ?
            WHERE id = ?`,
      args: [
        name,
        role,
        clean(body.district, 100),
        clean(body.phone, 32),
        clean(body.email, 160).toLowerCase(),
        now,
        now,
        device.id,
      ],
    });
    const updated = await db.execute({
      sql: "SELECT * FROM cabi_users WHERE id = ?",
      args: [device.id],
    });
    return res.status(200).json({ user: publicProfile(updated.rows[0]) });
  } catch (error) {
    console.error("[profile] request failed:", error.message);
    return res.status(500).json({ error: "Could not process profile request" });
  }
}
