import { describe, expect, it } from "vitest";
import { emptyData, reducer, resolveMonth } from "./model";
import { MAX_GOALS } from "./types";

describe("reducer", () => {
  it("addHabit usa o id que vem na ação e ignora id repetido", () => {
    let d = reducer(emptyData(), { type: "addHabit", key: "2026-12", habitId: "abc", name: " Treino " });
    expect(d.months["2026-12"].habits).toEqual([{ id: "abc", name: "Treino" }]);
    const same = reducer(d, { type: "addHabit", key: "2026-12", habitId: "abc", name: "Outro" });
    expect(same.months["2026-12"].habits).toHaveLength(1);
    d = reducer(d, { type: "addHabit", key: "2026-12", habitId: "def", name: "Ler" });
    expect(d.months["2026-12"].habits.map((h) => h.id)).toEqual(["abc", "def"]);
  });

  it("cycleMark faz — → ✓ → ✗ → —", () => {
    let d = reducer(emptyData(), { type: "addHabit", key: "2026-12", habitId: "h", name: "H" });
    const cycle = () => (d = reducer(d, { type: "cycleMark", key: "2026-12", habitId: "h", day: 5 }));
    cycle();
    expect(d.months["2026-12"].marks.h[5]).toBe("done");
    cycle();
    expect(d.months["2026-12"].marks.h[5]).toBe("fail");
    cycle();
    expect(d.months["2026-12"].marks.h[5]).toBeUndefined();
  });

  it("só cria um objeto novo para o mês alterado", () => {
    let d = reducer(emptyData(), { type: "addHabit", key: "2026-11", habitId: "h", name: "H" });
    d = reducer(d, { type: "addHabit", key: "2026-12", habitId: "h", name: "H" });
    const next = reducer(d, { type: "setNotes", key: "2026-12", notes: "oi" });
    expect(next.months["2026-11"]).toBe(d.months["2026-11"]);
    expect(next.months["2026-12"]).not.toBe(d.months["2026-12"]);
  });

  it("mês novo herda os hábitos do anterior", () => {
    const d = reducer(emptyData(), { type: "addHabit", key: "2026-11", habitId: "h", name: "H" });
    expect(resolveMonth(d, "2027-01").habits).toEqual([{ id: "h", name: "H" }]);
  });

  it("metas chave: começa sem nenhuma, adiciona, escreve, marca e remove", () => {
    const k = "2026-12";
    expect(resolveMonth(emptyData(), k).keyGoals).toEqual([]);
    let d = emptyData();
    for (let i = 0; i < 3; i++) d = reducer(d, { type: "addGoal", key: k });
    d = reducer(d, { type: "setGoalText", key: k, index: 0, text: "A" });
    d = reducer(d, { type: "setGoalText", key: k, index: 1, text: "B" });
    d = reducer(d, { type: "setGoalText", key: k, index: 2, text: "C" });
    d = reducer(d, { type: "cycleGoal", key: k, index: 2 });
    d = reducer(d, { type: "removeGoal", key: k, index: 1 });
    expect(d.months[k].keyGoals).toEqual([
      { text: "A", status: "none" },
      { text: "C", status: "done" },
    ]);
  });

  it("metas chave: no máximo MAX_GOALS", () => {
    let d = emptyData();
    for (let i = 0; i < MAX_GOALS + 3; i++) d = reducer(d, { type: "addGoal", key: "2026-12" });
    expect(d.months["2026-12"].keyGoals).toHaveLength(MAX_GOALS);
  });
});
