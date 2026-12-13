import { endSession } from "@/lib/server/auth";
import { getDb } from "@/lib/server/db";
import { isSameOrigin, jsonError } from "@/lib/server/http";

/** POST /api/auth/logout → deletes the session. */
export async function POST(request: Request) {
  if (!isSameOrigin(request)) return jsonError(403, "Origem não permitida.");
  await endSession(getDb());
  return Response.json({ ok: true });
}
