import { describe, expect, it } from "vitest";
import { emptyData, reducer, resolveMonth } from "./model";
import { MAX_GOALS, MAX_HABITS } from "./types";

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

  it("setMark marca, troca e apaga, sem passar pelo ciclo", () => {
    let d = reducer(emptyData(), { type: "addHabit", key: "2026-12", habitId: "h", name: "H" });
    d = reducer(d, { type: "setMark", key: "2026-12", habitId: "h", day: 3, mark: "fail" });
    expect(d.months["2026-12"].marks.h).toEqual({ 3: "fail" });
    d = reducer(d, { type: "setMark", key: "2026-12", habitId: "h", day: 3, mark: "done" });
    expect(d.months["2026-12"].marks.h).toEqual({ 3: "done" });
    d = reducer(d, { type: "setMark", key: "2026-12", habitId: "h", day: 3, mark: null });
    expect(d.months["2026-12"].marks.h).toEqual({});
  });

  it("addHabit ignora nome vazio e para em MAX_HABITS", () => {
    expect(reducer(emptyData(), { type: "addHabit", key: "2026-12", habitId: "h", name: "   " }).months).toEqual({});
    let d = emptyData();
    for (let i = 0; i < MAX_HABITS + 2; i++) d = reducer(d, { type: "addHabit", key: "2026-12", habitId: `h${i}`, name: `H${i}` });
    expect(d.months["2026-12"].habits).toHaveLength(MAX_HABITS);
  });

  it("renomear, mover (sem passar das pontas) e remover com as marcações", () => {
    const k = "2026-12";
    let d = emptyData();
    for (const id of ["a", "b"]) d = reducer(d, { type: "addHabit", key: k, habitId: id, name: id });
    const order = () => d.months[k].habits.map((h) => h.id);
    d = reducer(d, { type: "moveHabit", key: k, habitId: "a", delta: -1 }); // já é o primeiro
    expect(order()).toEqual(["a", "b"]);
    d = reducer(d, { type: "moveHabit", key: k, habitId: "a", delta: 1 });
    expect(order()).toEqual(["b", "a"]);
    d = reducer(d, { type: "renameHabit", key: k, habitId: "a", name: "Novo" });
    expect(d.months[k].habits[1].name).toBe("Novo");
    d = reducer(d, { type: "cycleMark", key: k, habitId: "a", day: 1 });
    d = reducer(d, { type: "removeHabit", key: k, habitId: "a" });
    expect(order()).toEqual(["b"]);
    expect(d.months[k].marks.a).toBeUndefined();
  });

  it("metas chave: no máximo MAX_GOALS", () => {
    let d = emptyData();
    for (let i = 0; i < MAX_GOALS + 3; i++) d = reducer(d, { type: "addGoal", key: "2026-12" });
    expect(d.months["2026-12"].keyGoals).toHaveLength(MAX_GOALS);
  });
});
