import { describe, expect, it } from "vitest";
import { addMonths, daysInMonth, elapsedDays, isoToday, monthLabel, splitIsoDate, weekdayLabel } from "./dates";

describe("datas do mês", () => {
  it("dias de cada mês, com fevereiro bissexto", () => {
    expect(["2026-02", "2028-02", "2026-11", "2026-12"].map(daysInMonth)).toEqual([28, 29, 30, 31]);
  });

  it("soma e subtrai meses atravessando o ano", () => {
    expect(addMonths("2026-12", 1)).toBe("2027-01");
    expect(addMonths("2026-01", -1)).toBe("2025-12");
    expect(addMonths("2026-05", -17)).toBe("2024-12");
  });

  it("hoje usa a data local, com zeros à esquerda", () => {
    expect(isoToday(new Date(2026, 0, 5, 23, 59))).toBe("2026-01-05");
  });

  it("separa a data e escreve os rótulos em português", () => {
    expect(splitIsoDate("2026-12-07")).toEqual({ key: "2026-12", day: 7 });
    expect(monthLabel("2026-03")).toBe("Março 2026");
    expect(weekdayLabel("2026-12-27")).toBe("domingo, 27 de dezembro");
  });

  it("dias já passados: mês anterior inteiro, atual até hoje, futuro nenhum", () => {
    expect(elapsedDays("2026-11", "2026-12-13")).toBe(30);
    expect(elapsedDays("2026-12", "2026-12-13")).toBe(13);
    expect(elapsedDays("2027-01", "2026-12-13")).toBe(0);
  });
});
