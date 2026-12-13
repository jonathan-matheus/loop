import { describe, expect, it } from "vitest";
import { emptyData, reducer, type Action } from "./model";
import { addDays, isoWeekNumber, weekDays, weekLabel, weekStart, weekView } from "./week";

describe("datas da semana", () => {
  it("a semana começa na segunda", () => {
    expect(weekStart("2026-12-13")).toBe("2026-12-07"); // domingo → segunda anterior
    expect(weekStart("2026-12-07")).toBe("2026-12-07"); // segunda
    expect(weekStart("2026-12-01")).toBe("2026-11-30"); // atravessa o mês
    expect(weekStart("2027-01-01")).toBe("2026-12-28"); // atravessa o ano
  });

  it("soma dias atravessando mês, ano e fevereiro bissexto", () => {
    expect(addDays("2026-12-31", 1)).toBe("2027-01-01");
    expect(addDays("2028-02-28", 1)).toBe("2028-02-29");
    expect(weekDays("2026-11-30")).toEqual([
      "2026-11-30", "2026-12-01", "2026-12-02", "2026-12-03", "2026-12-04", "2026-12-05", "2026-12-06",
    ]);
  });

  it("número da semana ISO", () => {
    expect(isoWeekNumber("2026-12-13")).toBe(50);
    expect(isoWeekNumber("2026-01-01")).toBe(1); // quinta-feira
    expect(isoWeekNumber("2027-01-01")).toBe(53); // sexta: ainda é a semana 53 de 2026
    expect(isoWeekNumber("2027-01-04")).toBe(1);
  });

  it("rótulo", () => {
    expect(weekLabel("2026-12-07")).toBe("7 – 13 dez 2026");
    expect(weekLabel("2026-11-30")).toBe("30 nov – 6 dez 2026");
    expect(weekLabel("2026-12-28")).toBe("28 dez 2026 – 3 jan 2027");
  });
});

describe("weekView", () => {
  const apply = (actions: Action[]) => actions.reduce(reducer, emptyData());

  it("conta só os dias até hoje e marca o futuro", () => {
    const data = apply([
      { type: "addHabit", key: "2026-12", habitId: "bike", name: "Bike" },
      { type: "addHabit", key: "2026-12", habitId: "ing", name: "Inglês" },
      { type: "cycleMark", key: "2026-12", habitId: "bike", day: 7 },
      { type: "cycleMark", key: "2026-12", habitId: "bike", day: 8 },
      { type: "cycleMark", key: "2026-12", habitId: "ing", day: 8 },
      { type: "cycleMark", key: "2026-12", habitId: "ing", day: 8 }, // ✗
    ]);
    const w = weekView(data, "2026-12-07", "2026-12-09"); // quarta
    expect(w.rows.map((r) => r.name)).toEqual(["Bike", "Inglês"]);
    expect(w.rows[0]).toMatchObject({ done: 2, possible: 3 });
    expect(w.rows[1]).toMatchObject({ done: 0, possible: 3 });
    expect(w.rows[1].cells[1].mark).toBe("fail");
    expect(w.days[2]).toMatchObject({ isToday: true, future: false });
    expect(w.days[3]).toMatchObject({ future: true, possible: 0 });
    expect(w).toMatchObject({ done: 2, possible: 6 });
    expect(w.days[1]).toMatchObject({ done: 1, possible: 2 });
  });

  it("semana que atravessa o mês usa a lista de cada mês", () => {
    const data = apply([
      { type: "addHabit", key: "2026-11", habitId: "a", name: "Antigo" },
      { type: "addHabit", key: "2026-11", habitId: "b", name: "Bike" },
      { type: "cycleMark", key: "2026-11", habitId: "b", day: 30 },
      // dezembro: herda a lista, tira "Antigo" e põe "Código"
      { type: "removeHabit", key: "2026-12", habitId: "a" },
      { type: "addHabit", key: "2026-12", habitId: "c", name: "Código" },
      { type: "cycleMark", key: "2026-12", habitId: "b", day: 1 },
    ]);
    const w = weekView(data, "2026-11-30", "2026-12-13");
    expect(w.rows.map((r) => r.name)).toEqual(["Bike", "Código", "Antigo"]);
    const [bike, codigo, antigo] = w.rows;
    expect(bike.cells.slice(0, 2).map((c) => c.mark)).toEqual(["done", "done"]);
    expect(bike.cells[0].key).toBe("2026-11");
    expect(codigo.cells[0].available).toBe(false); // 30/11: ainda não existia
    expect(codigo.possible).toBe(6);
    expect(antigo.cells.map((c) => c.available)).toEqual([true, false, false, false, false, false, false]);
    expect(antigo.possible).toBe(1);
  });

  it("mês ainda não usado herda os hábitos do anterior", () => {
    const data = apply([{ type: "addHabit", key: "2026-12", habitId: "b", name: "Bike" }]);
    const w = weekView(data, "2026-12-28", "2027-01-02");
    expect(w.rows).toHaveLength(1);
    expect(w.rows[0].cells.every((c) => c.available)).toBe(true);
    expect(w.rows[0].cells[4].key).toBe("2027-01");
  });
});
