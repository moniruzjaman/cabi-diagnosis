/**
 * User-profile store.
 *
 * Turso is the authoritative store for authenticated user identity/profile
 * data. In-memory store is used as a fallback for local preview/CI only
 * when Turso is not configured. Diagnosis images, reports, model weights,
 * and shared analytics never leave Turso.
 *
 * Backends:
 *   1. Turso SQLite — primary user/profile store
 *   2. In-memory     — local preview/CI only when database is not configured
 * data and all application data. Diagnosis images, reports, model weights,
 * and shared analytics are never included in user-profile records.
 *
 * Backends:
 *   1. Turso SQLite  — user identity store + all application data
 *   2. In-memory     — local preview/CI only when the database is not configured
 */

import { getTursoClient, ensureSchema, hasTurso } from "./turso.js";

const PREVIEW_USERS = new Map();

function publicUser(row) {
  if (!row) return null;
  return {
    id: row.id,
    email: row.email,
    name: row.name || null,
    picture_url: row.picture_url || null,
    locale: row.locale || null,
    created_at: row.created_at,
    last_login_at: row.last_login_at,
    login_count: Number(row.login_count) || 1,
  };
}

async function upsertTursoUser(profile) {
  await ensureSchema();
  const db = getTursoClient();
  if (!db) return null;
  const result = await db.execute({
    sql: `INSERT INTO users
            (google_sub, email, email_verified, name, picture_url, locale,
             created_at, last_login_at, login_count)
          VALUES (?, ?, ?, ?, ?, ?, ?, ?, 1)
          ON CONFLICT(google_sub) DO UPDATE SET
            email = excluded.email,
            email_verified = excluded.email_verified,
            name = COALESCE(excluded.name, users.name),
            picture_url = COALESCE(excluded.picture_url, users.picture_url),
            locale = COALESCE(excluded.locale, users.locale),
            last_login_at = excluded.last_login_at,
            login_count = users.login_count + 1
          RETURNING id, email, name, picture_url, locale,
                    created_at, last_login_at, login_count`,
    args: [
      profile.google_sub,
      profile.email,
      profile.email_verified ? 1 : 0,
      profile.name || null,
      profile.picture_url || null,
      profile.locale || null,
      profile.nowIso,
      profile.nowIso,
    ],
  });
  return publicUser(result.rows[0]);
}

function upsertMemoryUser(profile) {
  const existing = [...PREVIEW_USERS.values()].find((u) => u.google_sub === profile.google_sub);
  const nowIso = profile.nowIso;
  if (existing) {
    const next = {
      ...existing,
      email: profile.email,
      name: profile.name || existing.name,
      picture_url: profile.picture_url || existing.picture_url,
      locale: profile.locale || existing.locale,
      last_login_at: nowIso,
      login_count: (existing.login_count || 1) + 1,
    };
    PREVIEW_USERS.set(String(next.id), next);
    return publicUser(next);
  }
  const created = {
    id: `preview-${PREVIEW_USERS.size + 1}`,
    google_sub: profile.google_sub,
    email: profile.email,
    name: profile.name,
    picture_url: profile.picture_url,
    locale: profile.locale,
    created_at: nowIso,
    last_login_at: nowIso,
    login_count: 1,
  };
  PREVIEW_USERS.set(String(created.id), created);
  return publicUser(created);
}

export async function upsertUserProfile(profile) {
  const payload = { ...profile, nowIso: profile.nowIso || new Date().toISOString() };

  // Turso is the authoritative store. If unavailable, fall back to preview.
  const tursoUser = await upsertTursoUser(payload);
  if (tursoUser) return { user: tursoUser, backend: "turso" };

  return { user: upsertMemoryUser(payload), backend: "preview" };
}

export async function getUserById(id, googleSub = "") {
  if ((id == null || id === "") && !googleSub) return null;

  await ensureSchema();
  const db = getTursoClient();
  if (db) {
    const result = await db.execute({
      sql: googleSub
        ? `SELECT id, email, name, picture_url, locale, created_at, last_login_at, login_count
           FROM users WHERE google_sub = ?`
        : `SELECT id, email, name, picture_url, locale, created_at, last_login_at, login_count
           FROM users WHERE id = ?`,
      args: [googleSub || id],
    });
    return publicUser(result.rows[0]);
  }

  return publicUser(PREVIEW_USERS.get(String(id)) || null);
}

export function authStatus() {
  return {
    turso: hasTurso(),
    supabase: hasSupabase(),
    turso: !!(process.env.TURSO_DATABASE_URL && process.env.TURSO_AUTH_TOKEN),
    google: !!process.env.GOOGLE_CLIENT_ID,
    session: !!process.env.SESSION_SECRET,
  };
}
