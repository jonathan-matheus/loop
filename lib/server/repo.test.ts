import { eq } from "drizzle-orm";
import { afterAll, beforeAll, describe, expect, it } from "vitest";
import { emptyGoals, reducer, type Action } from "../model";
import type { AppData } from "../types";
import { getDb } from "./db";
import { runMigrations } from "./migrate";
import { applyAction, loadAppData } from "./repo";
import { users } from "./schema";

/** Runs against the real PostgreSQL from compose.yaml (DATABASE_URL), with a throwaway user. */
const hasDb = Boolean(process.env.DATABASE_URL);

describe.skipIf(!hasDb)("repo (PostgreSQL)", () => {
  let userId = "";

  beforeAll(async () => {
    await runMigrations();
    const [u] = await getDb()
      .insert(users)
      .values({ email: `teste-${Date.now()}@loop.test`, passwordHash: "x" })
      .returning({ id: users.id });
    userId = u.id;
  });

  afterAll(async () => {
    if (userId) await getDb().delete(users).where(eq(users.id, userId)); // everything else goes in cascade
  });

  it("grava cada ação e devolve o mesmo que o reducer calcula", async () => {
    const db = getDb();
    const actions: Action[] = [
      { type: "addHabit", key: "2026-11", habitId: "duo", name: "Duolingo" },
      { type: "addHabit", key: "2026-11", habitId: "ori", name: "Origamid" },
      { type: "cycleMark", key: "2026-11", habitId: "duo", day: 1 },
      { type: "cycleMark", key: "2026-11", habitId: "ori", day: 1 },
      { type: "cycleMark", key: "2026-11", habitId: "ori", day: 1 },
      { type: "setNotes", key: "2026-11", notes: "Mês bom" },
      { type: "addGoal", key: "2026-11" },
      { type: "addGoal", key: "2026-11" },
      { type: "addGoal", key: "2026-11" },
      { type: "setGoalText", key: "2026-11", index: 0, text: "Ler 1 livro" },
      { type: "setGoalText", key: "2026-11", index: 2, text: "Terminar seção 2" },
      { type: "cycleGoal", key: "2026-11", index: 2 },
      { type: "removeGoal", key: "2026-11", index: 1 },
      { type: "moveHabit", key: "2026-11", habitId: "ori", delta: -1 },
      { type: "cycleMark", key: "2026-12", habitId: "duo", day: 13 }, // dezembro herda a lista
      { type: "removeHabit", key: "2026-12", habitId: "ori" },
      { type: "setMotto", motto: "Sem atalhos." },
    ];
    let expected = await loadAppData(db, userId);
    for (const action of actions) {
      await applyAction(db, userId, action);
      expected = reducer(expected, action);
    }
    const stored = await loadAppData(db, userId);
    expect(stored).toEqual(expected);
    expect(stored.months["2026-11"].habits.map((h) => h.id)).toEqual(["ori", "duo"]);
    expect(stored.months["2026-11"].marks).toEqual({ duo: { 1: "done" }, ori: { 1: "fail" } });
    expect(stored.months["2026-12"].habits).toEqual([{ id: "duo", name: "Duolingo" }]);
    expect(stored.motto).toBe("Sem atalhos.");
  });

  it("replaceAll troca tudo, apagando meses que não estão no backup", async () => {
    const db = getDb();
    const backup: AppData = {
      version: 1,
      motto: "Importado",
      months: {
        "2025-01": { habits: [{ id: "x", name: "X" }], marks: { x: { 31: "done" } }, notes: "", keyGoals: emptyGoals() },
      },
    };
    await applyAction(db, userId, { type: "replaceAll", data: backup });
    expect(await loadAppData(db, userId)).toEqual(backup);
  });

  it("ações simultâneas do mesmo usuário não se perdem", async () => {
    const db = getDb();
    await applyAction(db, userId, { type: "addHabit", key: "2026-12", habitId: "c", name: "C" });
    await Promise.all(
      [1, 2, 3, 4, 5, 6, 7, 8].map((day) => applyAction(db, userId, { type: "cycleMark", key: "2026-12", habitId: "c", day })),
    );
    const stored = await loadAppData(db, userId);
    expect(Object.keys(stored.months["2026-12"].marks.c)).toHaveLength(8);
  });
});
