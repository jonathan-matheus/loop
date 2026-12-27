import { describe, expect, it } from "vitest";
import { emptyData, reducer, resolveMonth } from "./model";
import { monthStats, percent, streak } from "./stats";
import type { AppData, Mark } from "./types";

const K = "2026-12";
function mark(d: AppData, key: string, id: string, days: number[], value: Mark = "done") {
  return days.reduce((acc, day) => reducer(acc, { type: "setMark", key, habitId: id, day, mark: value }), d);
}
const withHabit = (key = K, id = "h") => reducer(emptyData(), { type: "addHabit", key, habitId: id, name: id });

describe("streak (dias seguidos)", () => {
  it("hoje sem marcação não quebra a sequência; hoje feito soma", () => {
    const d = mark(withHabit(), K, "h", [8, 9]);
    expect(streak(d, "h", "2026-12-10")).toBe(2);
    expect(streak(mark(d, K, "h", [10]), "h", "2026-12-10")).toBe(3);
  });

  it("✗ hoje zera, e um dia vazio no meio quebra", () => {
    const d = mark(withHabit(), K, "h", [6, 8, 9]);
    expect(streak(d, "h", "2026-12-10")).toBe(2);
    expect(streak(mark(d, K, "h", [10], "fail"), "h", "2026-12-10")).toBe(0);
  });

  it("continua no mês anterior, também no dia 1 sem marcação", () => {
    let d = mark(withHabit("2026-11"), "2026-11", "h", [28, 29, 30]);
    expect(streak(d, "h", "2026-12-01")).toBe(3);
    d = mark(d, K, "h", [1, 2]);
    expect(streak(d, "h", "2026-12-02")).toBe(5);
  });

  it("hábito sem nenhuma marcação tem sequência 0", () => {
    expect(streak(withHabit(), "h", "2026-12-10")).toBe(0);
    expect(streak(emptyData(), "nada", "2026-12-01")).toBe(0);
  });
});

describe("monthStats", () => {
  it("✗ e vazio contam igual, e só valem os dias até hoje", () => {
    let d = reducer(withHabit(), { type: "addHabit", key: K, habitId: "i", name: "i" });
    d = mark(mark(d, K, "h", [1, 2, 20]), K, "i", [1], "fail"); // dia 20 ainda não chegou
    const s = monthStats(d, resolveMonth(d, K), K, "2026-12-04");
    expect(s).toMatchObject({ elapsed: 4, done: 2, possible: 8, rate: 0.25 });
    expect(s.habits.map((h) => [h.done, h.fail, h.rate])).toEqual([[2, 0, 0.5], [0, 1, 0]]);
  });

  it("mês futuro ou sem hábitos dá 0, nunca NaN", () => {
    const d = withHabit();
    expect(monthStats(d, resolveMonth(d, "2027-01"), "2027-01", "2026-12-04")).toMatchObject({ possible: 0, rate: 0 });
    expect(monthStats(emptyData(), resolveMonth(emptyData(), K), K, "2026-12-04").rate).toBe(0);
  });

  it("percent arredonda", () => {
    expect([0, 0.254, 0.255, 1].map(percent)).toEqual(["0%", "25%", "26%", "100%"]);
  });
});
