import { describe, expect, it } from "vitest";
import { imageFileName } from "./exportImage";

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
