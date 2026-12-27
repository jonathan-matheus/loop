import { isSameOrigin, jsonError, readJson, withUser } from "@/lib/server/http";
import { applyAction } from "@/lib/server/repo";
import { LIMITS, parseAction } from "@/lib/validation";

/**
 * POST /api/actions { action } → applies one reducer action (the same ones
 * the screens dispatch) and saves it. Answers { ok: true }.
 */
export async function POST(request: Request) {
  if (!isSameOrigin(request)) return jsonError(403, "Origem não permitida.");
  return withUser(async ({ db, userId }) => {
    const body = (await readJson(request, LIMITS.backupBytes + 1_024)) as { action?: unknown } | undefined;
    if (!body) return jsonError(400, "Corpo da requisição inválido.");
    const parsed = parseAction(body.action);
    if (!parsed.ok) return jsonError(400, parsed.error);
    // a device with the wrong date must not close days that are not over (UTC+14 is the first time zone to change day)
    if (parsed.action.type === "closeDays" && parsed.action.today > new Date(Date.now() + 14 * 3_600_000).toISOString().slice(0, 10)) {
      return jsonError(400, "A data deste aparelho está adiantada. Confira o relógio.");
    }
    await applyAction(db, userId, parsed.action);
    return Response.json({ ok: true });
  });
}
