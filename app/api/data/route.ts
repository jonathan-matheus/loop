import { withUser } from "@/lib/server/http";
import { loadAppData } from "@/lib/server/repo";

/** GET /api/data → all of the user's data (AppData). */
export async function GET() {
  return withUser(async ({ db, userId }) =>
    Response.json(await loadAppData(db, userId), { headers: { "Cache-Control": "no-store" } }),
  );
}
