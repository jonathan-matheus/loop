import { isoToday } from "@/lib/dates";
import { isSameOrigin, jsonError, readJson, withUser } from "@/lib/server/http";
import { applyAction, loadAppData } from "@/lib/server/repo";
import { LIMITS, validateBackup } from "@/lib/validation";

/** GET /api/backup → downloads all data as a JSON file (same format as the app's backup). */
export async function GET() {
  return withUser(async ({ db, userId }) => {
    const data = await loadAppData(db, userId);
    return new Response(JSON.stringify(data, null, 2), {
      headers: {
        "Content-Type": "application/json; charset=utf-8",
        "Content-Disposition": `attachment; filename="loop-backup-${isoToday()}.json"`,
        "Cache-Control": "no-store",
      },
    });
  });
}

/** PUT /api/backup (JSON body) → replaces all data with the backup. */
export async function PUT(request: Request) {
  if (!isSameOrigin(request)) return jsonError(403, "Origem não permitida.");
  return withUser(async ({ db, userId }) => {
    const raw = await readJson(request, LIMITS.backupBytes);
    if (raw === undefined) return jsonError(400, "Arquivo grande demais ou não é JSON.");
    let data;
    try {
      data = validateBackup(raw);
    } catch (err) {
      return jsonError(400, err instanceof Error ? err.message : "Backup inválido.");
    }
    await applyAction(db, userId, { type: "replaceAll", data });
    return Response.json({ ok: true, months: Object.keys(data.months).length });
  });
}
