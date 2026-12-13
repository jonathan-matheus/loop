import { describe, expect, it } from "vitest";
import { emptyData, reducer, type Action } from "./model";
import { monthWheel, weekWheel } from "./wheel";

const apply = (actions: Action[]) => actions.reduce(reducer, emptyData());

describe("monthWheel", () => {
  it("uma fatia por dia do mês, futuro bloqueado, hoje marcado", () => {
    const data = apply([
      { type: "addHabit", key: "2026-12", habitId: "b", name: "Bike" },
      { type: "cycleMark", key: "2026-12", habitId: "b", day: 2 },
    ]);
    const w = monthWheel(data, "2026-12", "2026-12-13");
    expect(w.slices).toHaveLength(31);
    expect(w.slices[1].marks.b).toBe("done");
    expect(w.slices[12]).toMatchObject({ isToday: true, locked: false, label: "13" });
    expect(w.slices[13].locked).toBe(true);
    expect(w.center).toEqual({ title: "MÊS/ANO", line1: "DEZEMBRO", line2: "2026" });
    expect(w.rings).toEqual([{ id: "b", name: "Bike" }]);
  });
});

describe("weekWheel", () => {
  it("7 fatias de segunda a domingo, com o dia da semana", () => {
    const data = apply([
      { type: "addHabit", key: "2026-12", habitId: "b", name: "Bike" },
      { type: "cycleMark", key: "2026-12", habitId: "b", day: 8 },
    ]);
    const w = weekWheel(data, "2026-12-07", "2026-12-09");
    expect(w.slices.map((s) => `${s.sublabel} ${s.label}`)).toEqual([
      "SEG 7", "TER 8", "QUA 9", "QUI 10", "SEX 11", "SÁB 12", "DOM 13",
    ]);
    expect(w.slices[1].marks.b).toBe("done");
    expect(w.slices[2].isToday).toBe(true);
    expect(w.slices[3].locked).toBe(true);
    expect(w.center).toEqual({ title: "SEMANA 50", line1: "7–13 DEZ", line2: "2026" });
  });

  it("semana entre dois meses grava em cada mês e deixa em branco o hábito que não existia", () => {
    const data = apply([
      { type: "addHabit", key: "2026-11", habitId: "b", name: "Bike" },
      { type: "addHabit", key: "2026-12", habitId: "c", name: "Código" }, // dezembro herda Bike e ganha Código
    ]);
    const w = weekWheel(data, "2026-11-30", "2026-12-13");
    expect(w.slices[0]).toMatchObject({ key: "2026-11", day: 30 });
    expect(w.slices[1]).toMatchObject({ key: "2026-12", day: 1 });
    expect("c" in w.slices[0].marks).toBe(false); // 30/11: Código ainda não existia
    expect("c" in w.slices[1].marks).toBe(true);
    expect(w.center).toMatchObject({ title: "SEMANA 49", line1: "30 NOV–6 DEZ" });
  });

  it("semana na virada do ano usa o ano do domingo", () => {
    const w = weekWheel(emptyData(), "2026-12-28", "2026-12-13");
    expect(w.center).toEqual({ title: "SEMANA 53", line1: "28 DEZ–3 JAN", line2: "2027" });
    expect(w.slices.every((s) => s.locked)).toBe(true);
  });
});
