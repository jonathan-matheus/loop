import "server-only";
import { createHash, randomBytes } from "node:crypto";
import { hash, verify } from "@node-rs/argon2";
import { and, eq, gt, lt } from "drizzle-orm";
import { cookies } from "next/headers";
import type { Db } from "./db";
import { sessions, users } from "./schema";

/**
 * Login with e-mail and password, sessions in an httpOnly cookie.
 * - Passwords: argon2id (library defaults: 19 MiB, 2 passes).
 * - Session token: 32 random bytes in the cookie; the database keeps only its SHA-256.
 * - Sessions last 30 days and are renewed when used in the last 15.
 */

export const SESSION_COOKIE = "loop_session";
const SESSION_DAYS = 30;
const RENEW_WHEN_DAYS_LEFT = 15;
const DAY_MS = 86_400_000;

export const normalizeEmail = (email: string) => email.trim().toLowerCase();

export function hashPassword(password: string): Promise<string> {
  return hash(password);
}

let dummyHash: Promise<string> | null = null;

/** Checks the password; when the user does not exist it still spends the same time hashing. */
export async function verifyLogin(db: Db, email: string, password: string): Promise<string | null> {
  const [user] = await db
    .select({ id: users.id, passwordHash: users.passwordHash })
    .from(users)
    .where(eq(users.email, normalizeEmail(email)));
  if (!user) {
    dummyHash ??= hash("loop-dummy-password");
    await verify(await dummyHash, password).catch(() => false);
    return null;
  }
  const ok = await verify(user.passwordHash, password).catch(() => false);
  return ok ? user.id : null;
}

const tokenId = (token: string) => createHash("sha256").update(token).digest("hex");

function cookieOptions(expires: Date) {
  return {
    httpOnly: true,
    secure: process.env.NODE_ENV === "production",
    sameSite: "lax" as const,
    path: "/",
    expires,
  };
}

export async function startSession(db: Db, userId: string) {
  const token = randomBytes(32).toString("base64url");
  const expiresAt = new Date(Date.now() + SESSION_DAYS * DAY_MS);
  await db.insert(sessions).values({ id: tokenId(token), userId, expiresAt });
  // Housekeeping: drop this user's expired sessions.
  await db.delete(sessions).where(and(eq(sessions.userId, userId), lt(sessions.expiresAt, new Date())));
  (await cookies()).set(SESSION_COOKIE, token, cookieOptions(expiresAt));
}

export async function endSession(db: Db) {
  const store = await cookies();
  const token = store.get(SESSION_COOKIE)?.value;
  if (token) await db.delete(sessions).where(eq(sessions.id, tokenId(token)));
  store.delete(SESSION_COOKIE);
}

/** The logged-in user's id, or null. Renews the session when it is getting old. */
export async function currentUserId(db: Db): Promise<string | null> {
  const store = await cookies();
  const token = store.get(SESSION_COOKIE)?.value;
  if (!token) return null;
  const id = tokenId(token);
  const [session] =
    token.length > 100
      ? []
      : await db
          .select({ userId: sessions.userId, expiresAt: sessions.expiresAt })
          .from(sessions)
          .where(and(eq(sessions.id, id), gt(sessions.expiresAt, new Date())));
  if (!session) {
    // Stale cookie: remove it, or proxy.ts would keep sending /login back to /.
    store.delete(SESSION_COOKIE);
    return null;
  }

  if (session.expiresAt.getTime() - Date.now() < RENEW_WHEN_DAYS_LEFT * DAY_MS) {
    const expiresAt = new Date(Date.now() + SESSION_DAYS * DAY_MS);
    await db.update(sessions).set({ expiresAt }).where(eq(sessions.id, id));
    store.set(SESSION_COOKIE, token, cookieOptions(expiresAt));
  }
  return session.userId;
}

/* ---------- brute-force protection (in memory: one container, one user) ---------- */

const WINDOW_MS = 15 * 60_000;
const MAX_FAILS = { email: 5, ip: 20 };
const failures = new Map<string, { count: number; resetAt: number }>();

function bucket(key: string) {
  const now = Date.now();
  const entry = failures.get(key);
  if (!entry || entry.resetAt < now) return { count: 0, resetAt: now + WINDOW_MS };
  return entry;
}

/** Seconds to wait before the next login attempt, or 0 when allowed. */
export function loginBlockedFor(email: string, ip: string): number {
  const e = bucket(`e:${normalizeEmail(email)}`);
  const i = bucket(`i:${ip}`);
  const blocked = [e.count >= MAX_FAILS.email ? e.resetAt : 0, i.count >= MAX_FAILS.ip ? i.resetAt : 0];
  const until = Math.max(...blocked);
  return until ? Math.ceil((until - Date.now()) / 1000) : 0;
}

export function recordLoginFailure(email: string, ip: string) {
  if (failures.size > 10_000) failures.clear(); // never let the map grow without bound
  for (const key of [`e:${normalizeEmail(email)}`, `i:${ip}`]) {
    const entry = bucket(key);
    failures.set(key, { count: entry.count + 1, resetAt: entry.resetAt });
  }
}

export function clearLoginFailures(email: string) {
  failures.delete(`e:${normalizeEmail(email)}`);
}
