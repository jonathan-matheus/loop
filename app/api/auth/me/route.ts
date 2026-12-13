import { eq } from "drizzle-orm";
import { withUser } from "@/lib/server/http";
import { users } from "@/lib/server/schema";

/** GET /api/auth/me → { email } of the logged-in user. */
export async function GET() {
  return withUser(async ({ db, userId }) => {
    const [user] = await db.select({ email: users.email }).from(users).where(eq(users.id, userId));
    return Response.json({ email: user?.email ?? null });
  });
}
