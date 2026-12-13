import "server-only";
import { and, asc, eq } from "drizzle-orm";
import { DEFAULT_MOTTO, emptyGoals, reducer, type Action } from "../model";
import type { AppData, GoalStatus, Mark, MonthData } from "../types";
import type { Db } from "./db";
import { habits, keyGoals, marks, months, users } from "./schema";

/**
 * Reads and writes one user's AppData. The business rules live in the same
 * pure reducer the browser uses (lib/model.ts): the server loads the data,
 * applies the action and saves only the months the action changed.
 */

type Tx = Parameters<Parameters<Db["transaction"]>[0]>[0];
type Conn = Db | Tx;

export async function loadAppData(db: Conn, userId: string): Promise<AppData> {
  const [user] = await db.select({ motto: users.motto }).from(users).where(eq(users.id, userId));
  // One after the other: inside a transaction they share a single connection.
  const monthRows = await db.select().from(months).where(eq(months.userId, userId));
  const habitRows = await db.select().from(habits).where(eq(habits.userId, userId)).orderBy(asc(habits.position));
  const markRows = await db.select().from(marks).where(eq(marks.userId, userId));
  const goalRows = await db.select().from(keyGoals).where(eq(keyGoals.userId, userId)).orderBy(asc(keyGoals.position));

  const data: AppData = { version: 1, motto: user?.motto ?? DEFAULT_MOTTO, months: {} };
  for (const m of monthRows) {
    data.months[m.key] = { habits: [], marks: {}, notes: m.notes, keyGoals: emptyGoals() };
  }
  for (const h of habitRows) data.months[h.monthKey]?.habits.push({ id: h.id, name: h.name });
  for (const k of markRows) {
    const month = data.months[k.monthKey];
    if (!month) continue;
    (month.marks[k.habitId] ??= {})[k.day] = k.mark as Mark;
  }
  for (const g of goalRows) {
    const month = data.months[g.monthKey];
    if (month && g.position < month.keyGoals.length) {
      month.keyGoals[g.position] = { text: g.text, status: g.status as GoalStatus };
    }
  }
  return data;
}

/** Replaces everything stored for one month with `month`. */
async function saveMonth(tx: Tx, userId: string, key: string, month: MonthData) {
  await tx
    .insert(months)
    .values({ userId, key, notes: month.notes })
    .onConflictDoUpdate({ target: [months.userId, months.key], set: { notes: month.notes, updatedAt: new Date() } });

  const inMonth = (table: typeof habits | typeof keyGoals) => and(eq(table.userId, userId), eq(table.monthKey, key));
  await tx.delete(habits).where(inMonth(habits)); // marks go in cascade
  await tx.delete(keyGoals).where(inMonth(keyGoals));

  if (month.habits.length) {
    await tx.insert(habits).values(month.habits.map((h, position) => ({ userId, monthKey: key, id: h.id, name: h.name, position })));
  }
  const ids = new Set(month.habits.map((h) => h.id));
  const markRows = Object.entries(month.marks).flatMap(([habitId, byDay]) =>
    ids.has(habitId)
      ? Object.entries(byDay).map(([day, mark]) => ({ userId, monthKey: key, habitId, day: Number(day), mark }))
      : [],
  );
  if (markRows.length) await tx.insert(marks).values(markRows);
  await tx
    .insert(keyGoals)
    .values(month.keyGoals.map((g, position) => ({ userId, monthKey: key, position, text: g.text, status: g.status })));
}

/** Applies one action for one user, atomically. Returns the new data. */
export async function applyAction(db: Db, userId: string, action: Action): Promise<AppData> {
  return db.transaction(async (tx) => {
    // Lock the user's row: two requests from the same user never interleave.
    await tx.select({ id: users.id }).from(users).where(eq(users.id, userId)).for("update");

    const before = await loadAppData(tx, userId);
    const after = reducer(before, action);

    if (action.type === "replaceAll") {
      await tx.delete(months).where(eq(months.userId, userId));
    }
    if (after.motto !== before.motto) {
      await tx.update(users).set({ motto: after.motto }).where(eq(users.id, userId));
    }
    for (const [key, month] of Object.entries(after.months)) {
      // The reducer only builds a new object for the month it changed.
      if (action.type === "replaceAll" || before.months[key] !== month) await saveMonth(tx, userId, key, month);
    }
    return after;
  });
}
