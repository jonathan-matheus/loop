import "server-only";
import { currentUserId } from "./auth";
import { getDb, type Db } from "./db";

/** Helpers shared by the route handlers in app/api. */

export function jsonError(status: number, error: string, headers?: HeadersInit) {
  return Response.json({ error }, { status, headers });
}

/**
 * CSRF guard for requests that change data. The session cookie is SameSite=Lax,
 * and on top of that a browser request must come from this same site.
 */
export function isSameOrigin(request: Request): boolean {
  const origin = request.headers.get("origin");
  const fetchSite = request.headers.get("sec-fetch-site");
  if (fetchSite && fetchSite !== "same-origin" && fetchSite !== "none") return false;
  if (!origin) return true; // not a browser (curl, scripts): the cookie alone authenticates
  const host = request.headers.get("x-forwarded-host") ?? request.headers.get("host");
  try {
    return new URL(origin).host === host;
  } catch {
    return false;
  }
}

/** Reads a JSON body of at most `maxBytes`. Returns undefined when it is too big or not JSON. */
export async function readJson(request: Request, maxBytes: number): Promise<unknown> {
  const declared = Number(request.headers.get("content-length") ?? 0);
  if (declared > maxBytes) return undefined;
  const text = await request.text();
  if (text.length > maxBytes) return undefined;
  try {
    return JSON.parse(text);
  } catch {
    return undefined;
  }
}

export function clientIp(request: Request): string {
  return request.headers.get("x-forwarded-for")?.split(",")[0].trim() || request.headers.get("x-real-ip") || "local";
}

type Authed = { db: Db; userId: string };

/** Runs `handler` only for a logged-in user; otherwise answers 401. */
export async function withUser(handler: (ctx: Authed) => Promise<Response>): Promise<Response> {
  const db = getDb();
  const userId = await currentUserId(db);
  if (!userId) return jsonError(401, "Sessão expirada. Entre de novo.");
  return handler({ db, userId });
}
