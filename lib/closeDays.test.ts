import { describe, expect, it } from "vitest";
import { closeDays, emptyData, reducer, type Action } from "./model";
import { monthStats } from "./stats";
import { parseAction, validateBackup } from "./validation";
import { weekView } from "./week";
import { monthWheel } from "./wheel";

const K = "2026-12";
const apply = (actions: Action[]) => actions.reduce(reducer, emptyData());
const add = (key: string, habitId: string, since?: string): Action => ({ type: "addHabit", key, habitId, name: habitId, since });
const mark = (key: string, habitId: string, day: number, m: "done" | "fail" = "done"): Action => ({ type: "setMark", key, habitId, day, mark: m });

describe("closeDays (dia que termina sem marcação vira ✗)", () => {
  it("preenche os dias passados, preserva o que foi marcado e não mexe em hoje", () => {
    const d = closeDays(apply([add(K, "h"), mark(K, "h", 2)]), "2026-12-04");
    expect(d.months[K].marks.h).toEqual({ 1: "fail", 2: "done", 3: "fail" });
  });

  it("hábito criado no meio do mês só é cobrado a partir desse dia", () => {
    const d = closeDays(apply([add(K, "novo", "2026-12-15")]), "2026-12-18");
    expect(d.months[K].marks.novo).toEqual({ 15: "fail", 16: "fail", 17: "fail" });
  });

  it("no próprio dia da criação e no dia 1 não há nada a fechar: devolve o mesmo objeto", () => {
    const created = apply([add(K, "h", "2026-12-15")]);
    expect(closeDays(created, "2026-12-15")).toBe(created);
    const first = apply([add(K, "h")]);
    expect(closeDays(first, "2026-12-01")).toBe(first);
    expect(closeDays(emptyData(), "2026-12-10")).toEqual(emptyData());
  });

  it("fechar de novo não muda nada, e corrigir para ✓ depois continua valendo", () => {
    const closed = closeDays(apply([add(K, "h")]), "2026-12-04");
    expect(closeDays(closed, "2026-12-04")).toBe(closed);
    const fixed = reducer(closed, mark(K, "h", 2));
    expect(closeDays(fixed, "2026-12-05").months[K].marks.h).toEqual({ 1: "fail", 2: "done", 3: "fail", 4: "fail" });
  });

  it("vira o mês: fecha o anterior inteiro e o novo, com a lista herdada", () => {
    const d = closeDays(apply([add("2026-11", "h", "2026-11-29")]), "2027-01-02");
    expect(d.months["2026-11"].marks.h).toEqual({ 29: "fail", 30: "fail" });
    expect(Object.keys(d.months[K].marks.h)).toHaveLength(31);
    expect(d.months["2027-01"].marks.h).toEqual({ 1: "fail" });
    expect(d.months["2027-01"].habits).toEqual([{ id: "h", name: "h", since: "2026-11-29" }]);
  });

  it("mês sem uso entre dois usados fica de fora, e mês futuro também", () => {
    const d = closeDays(apply([add("2026-09", "h"), add("2026-11", "i"), { type: "setNotes", key: "2027-03", notes: "x" }]), "2026-12-02");
    expect(Object.keys(d.months).sort()).toEqual(["2026-09", "2026-11", "2026-12", "2027-03"]);
    expect(d.months["2027-03"].marks).toEqual({});
  });

  it("ausência de mais de 12 meses não enche o histórico de meses vazios", () => {
    const d = closeDays(apply([add("2020-01", "h")]), "2026-12-10");
    expect(Object.keys(d.months)).toEqual(["2020-01"]);
  });
});

describe("dias antes de o hábito existir", () => {
  const data = apply([add(K, "velho"), add(K, "novo", "2026-12-09"), mark(K, "novo", 9), mark(K, "velho", 9)]);

  it("não contam na % do mês nem na da semana", () => {
    const s = monthStats(data, data.months[K], K, "2026-12-10");
    expect(s.habits.map((h) => [h.possible, h.rate])).toEqual([[10, 0.1], [2, 0.5]]);
    expect(s.possible).toBe(12);
    expect(weekView(data, "2026-12-07", "2026-12-10").rows.map((r) => r.possible)).toEqual([4, 2]);
  });

  it("aparecem apagados na roda, a não ser que sejam marcados à mão", () => {
    const w = monthWheel(reducer(data, mark(K, "novo", 3)), K, "2026-12-10");
    expect("novo" in w.slices[0].marks).toBe(false);
    expect(w.slices[2].marks.novo).toBe("done");
    expect("novo" in w.slices[8].marks).toBe(true);
  });
});

describe("validação", () => {
  it("aceita datas reais e recusa as que não existem", () => {
    expect(parseAction({ type: "closeDays", today: "2026-12-27" }).ok).toBe(true);
    for (const today of ["2026-02-30", "27/12/2026", "", undefined]) expect(parseAction({ type: "closeDays", today }).ok).toBe(false);
    expect(parseAction({ type: "addHabit", key: K, habitId: "h", name: "H", since: "ontem" }).ok).toBe(false);
  });

  it("backup com e sem a data de criação", () => {
    const habits = [{ id: "a", name: "A", since: "2026-12-05" }, { id: "b", name: "B" }];
    const months = { [K]: { habits, marks: {}, notes: "", keyGoals: [] } };
    expect(validateBackup({ version: 1, motto: "", months }).months[K].habits).toEqual(habits);
  });
});
