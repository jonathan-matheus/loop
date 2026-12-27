import { z } from "zod";
import { clearLoginFailures, loginBlockedFor, recordLoginFailure, startSession, verifyLogin } from "@/lib/server/auth";
import { getDb } from "@/lib/server/db";
import { clientIp, isSameOrigin, jsonError, readJson, readText } from "@/lib/server/http";

const bodySchema = z.object({
  email: z.string().trim().min(3).max(254),
  password: z.string().min(1).max(256),
});

/**
 * POST /api/auth/login → sets the session cookie.
 * - JSON { email, password } (the login screen with JavaScript): answers JSON.
 * - HTML form post (before JavaScript loads): answers with a 303 redirect,
 *   so the password always travels in the body, never in the URL.
 */
export async function POST(request: Request) {
  const isForm = (request.headers.get("content-type") ?? "").includes("application/x-www-form-urlencoded");
  const fail = (status: number, error: string, code: string, headers?: HeadersInit) =>
    isForm ? redirect(request, `/login?erro=${code}`) : jsonError(status, error, headers);

  if (!isSameOrigin(request)) return fail(403, "Origem não permitida.", "origem");

  let raw: unknown;
  if (isForm) {
    const text = await readText(request, 4_096);
    raw = text === undefined ? undefined : Object.fromEntries(new URLSearchParams(text));
  } else {
    raw = await readJson(request, 4_096);
  }
  const body = bodySchema.safeParse(raw);
  if (!body.success) return fail(400, "Informe e-mail e senha.", "dados");
  const { email, password } = body.data;

  const ip = clientIp(request);
  const wait = loginBlockedFor(email, ip);
  if (wait) {
    return fail(429, `Muitas tentativas. Tente de novo em ${Math.ceil(wait / 60)} min.`, "bloqueado", {
      "Retry-After": String(wait),
    });
  }

  const db = getDb();
  const userId = await verifyLogin(db, email, password);
  if (!userId) {
    recordLoginFailure(email, ip);
    return fail(401, "E-mail ou senha incorretos.", "credenciais");
  }
  clearLoginFailures(email);
  await startSession(db, userId);
  return isForm ? redirect(request, "/") : Response.json({ ok: true });
}

function redirect(request: Request, path: string) {
  // relative to the address the browser used (works behind the reverse proxy)
  const host = request.headers.get("x-forwarded-host") ?? request.headers.get("host");
  const proto = request.headers.get("x-forwarded-proto") ?? new URL(request.url).protocol.replace(":", "");
  return Response.redirect(`${proto}://${host}${path}`, 303);
}
