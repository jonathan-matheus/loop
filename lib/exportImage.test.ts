import { describe, expect, it } from "vitest";
import { defaultTitle, imageFileName, wheelStats } from "./exportImage";
import { emptyData, reducer, type Action } from "./model";
import { monthWheel, weekWheel } from "./wheel";

describe("imageFileName", () => {
  it("mês e semana", () => {
    expect(imageFileName({ mode: "month", key: "2026-12" })).toBe("loop-2026-12.png");
    expect(imageFileName({ mode: "week", start: "2026-12-07" })).toBe("loop-semana-2026-W50.png");
  });

  it("semana da virada usa o ano da semana ISO", () => {
    expect(imageFileName({ mode: "week", start: "2026-12-28" })).toBe("loop-semana-2026-W53.png");
    expect(imageFileName({ mode: "week", start: "2027-01-04" })).toBe("loop-semana-2027-W01.png");
  });
});

describe("números e título da imagem", () => {
  const data = (
    [
      { type: "addHabit", key: "2026-12", habitId: "a", name: "A" },
      { type: "addHabit", key: "2026-12", habitId: "b", name: "B" },
      { type: "cycleMark", key: "2026-12", habitId: "a", day: 1 },
      { type: "cycleMark", key: "2026-12", habitId: "b", day: 1 },
      { type: "cycleMark", key: "2026-12", habitId: "a", day: 2 },
    ] as Action[]
  ).reduce(reducer, emptyData());

  it("conta só dias passados e dias completos", () => {
    expect(wheelStats(monthWheel(data, "2026-12", "2026-12-03"))).toEqual({ done: 3, possible: 6, fullDays: 1, days: 3, streak: 1 });
  });

  it("título automático do mês e da semana", () => {
    expect(defaultTitle(monthWheel(data, "2026-12", "2026-12-03"), false)).toEqual({ title: "Dezembro 2026", subtitle: "" });
    expect(defaultTitle(weekWheel(data, "2026-11-30", "2026-12-03"), true)).toEqual({
      title: "Semana 49",
      subtitle: "30 nov–6 dez 2026",
    });
  });
});

describe("melhor sequência", () => {
  it("conta dias completos seguidos e recomeça quando um falha", () => {
    const acts: Action[] = [{ type: "addHabit", key: "2026-12", habitId: "a", name: "A" }];
    for (const day of [1, 2, 4, 5, 6]) acts.push({ type: "cycleMark", key: "2026-12", habitId: "a", day });
    const d = acts.reduce(reducer, emptyData());
    const s = wheelStats(monthWheel(d, "2026-12", "2026-12-08"));
    expect(s.fullDays).toBe(5);
    expect(s.streak).toBe(3);
  });
});

