import { describe, expect, it } from "vitest";
import { emptyGoals } from "./model";
import { parseAction, validateBackup } from "./validation";

const valid = () => ({
  version: 1,
  motto: "Lema",
  months: {
    "2026-11": {
      habits: [{ id: "h1", name: "Duolingo" }],
      marks: { h1: { "1": "done", "30": "fail" } },
      notes: "ok",
      keyGoals: emptyGoals(),
    },
  },
});

describe("validateBackup", () => {
  it("aceita um backup válido", () => {
    expect(validateBackup(valid()).months["2026-11"].habits[0].name).toBe("Duolingo");
  });

  it("completa notes e keyGoals que faltam", () => {
    const b = valid() as { months: Record<string, Record<string, unknown>> };
    delete b.months["2026-11"].notes;
    delete b.months["2026-11"].keyGoals;
    const m = validateBackup(b).months["2026-11"];
    expect(m.notes).toBe("");
    expect(m.keyGoals).toEqual([]);
  });

  it("recusa o que não é backup do Loop", () => {
    expect(() => validateBackup({ foo: 1 })).toThrow("não é um backup");
    expect(() => validateBackup(null)).toThrow("não é um backup");
  });

  it("recusa nome de hábito que não é texto (quebraria a tela)", () => {
    const b = valid();
    (b.months["2026-11"].habits[0] as { name: unknown }).name = { x: 1 };
    expect(() => validateBackup(b)).toThrow("Backup inválido");
  });

  it("recusa dia que não existe no mês", () => {
    const b = valid();
    (b.months["2026-11"].marks.h1 as Record<string, string>)["31"] = "done"; // novembro tem 30
    expect(() => validateBackup(b)).toThrow("Dia 31");
  });

  it("recusa marcação de hábito inexistente e marca desconhecida", () => {
    const a = valid();
    (a.months["2026-11"].marks as Record<string, object>).fantasma = { "1": "done" };
    expect(() => validateBackup(a)).toThrow();
    const b = valid();
    (b.months["2026-11"].marks.h1 as Record<string, string>)["2"] = "talvez";
    expect(() => validateBackup(b)).toThrow();
  });

  it("recusa chave de mês inválida e mais de 8 hábitos", () => {
    const a = valid() as { months: Record<string, unknown> };
    a.months["2026-13"] = a.months["2026-11"];
    expect(() => validateBackup(a)).toThrow();
    const b = valid();
    b.months["2026-11"].habits = Array.from({ length: 9 }, (_, i) => ({ id: `h${i}`, name: `H${i}` }));
    expect(() => validateBackup(b)).toThrow();
  });
});

describe("parseAction", () => {
  it("aceita ações válidas", () => {
    expect(parseAction({ type: "cycleMark", key: "2026-12", habitId: "h1", day: 13 }).ok).toBe(true);
    expect(parseAction({ type: "addGoal", key: "2026-12" }).ok).toBe(true);
    expect(parseAction({ type: "removeGoal", key: "2026-12", index: 19 }).ok).toBe(true);
    expect(parseAction({ type: "removeGoal", key: "2026-12", index: 20 }).ok).toBe(false);
    expect(parseAction({ type: "setMotto", motto: "x" }).ok).toBe(true);
  });

  it("recusa tipo desconhecido, dia impossível e texto grande demais", () => {
    expect(parseAction({ type: "dropTable" }).ok).toBe(false);
    expect(parseAction({ type: "cycleMark", key: "2027-02", habitId: "h1", day: 29 }).ok).toBe(false);
    expect(parseAction({ type: "setNotes", key: "2026-12", notes: "x".repeat(5001) }).ok).toBe(false);
    expect(parseAction({ type: "addHabit", key: "2026-12", habitId: "a b", name: "x" }).ok).toBe(false);
  });
});
