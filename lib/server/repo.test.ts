import { eq } from "drizzle-orm";
import { afterAll, beforeAll, describe, expect, it } from "vitest";
import { DEFAULT_STYLE } from "../imageStyle";
import { emptyGoals, reducer, type Action } from "../model";
import type { AppData } from "../types";
import { getDb } from "./db";
import { applyAction, loadAppData } from "./repo";
import { users } from "./schema";

/** Runs against the real PostgreSQL from compose.yaml (DATABASE_URL), with a throwaway user. */
const hasDb = Boolean(process.env.DATABASE_URL);

describe.skipIf(!hasDb)("repo (PostgreSQL)", () => {
  let userId = "";

  beforeAll(async () => {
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
      { type: "addHabit", key: "2026-11", habitId: "ori", name: "Origamid", since: "2026-11-01" },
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
      { type: "setImageStyle", style: { ...DEFAULT_STYLE, template: "vibrante", format: "story", handle: "@eu" } },
      { type: "moveHabit", key: "2026-11", habitId: "ori", delta: -1 },
      { type: "cycleMark", key: "2026-12", habitId: "duo", day: 13 }, // dezembro herda a lista
      { type: "removeHabit", key: "2026-12", habitId: "ori" },
      { type: "closeDays", today: "2026-12-15" }, // dias 1 a 12 e 14 viram ✗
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
    expect(stored.months["2026-11"].marks.duo).toMatchObject({ 1: "done", 2: "fail", 30: "fail" });
    expect(stored.months["2026-11"].habits[0].since).toBe("2026-11-01");
    expect(stored.months["2026-12"].marks.duo).toMatchObject({ 12: "fail", 13: "done", 14: "fail" });
    expect(stored.months["2026-12"].marks.duo[15]).toBeUndefined();
    expect(stored.months["2026-12"].habits).toEqual([{ id: "duo", name: "Duolingo" }]);
    expect(stored.motto).toBe("Sem atalhos.");
    expect(stored.imageStyle).toMatchObject({ template: "vibrante", format: "story", handle: "@eu" });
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
    const stored = await loadAppData(db, userId);
    expect(stored).toEqual({ ...backup, imageStyle: stored.imageStyle });
    // backup antigo, sem estilo da imagem: o estilo salvo continua
    expect(stored.imageStyle).toMatchObject({ template: "vibrante", handle: "@eu" });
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
