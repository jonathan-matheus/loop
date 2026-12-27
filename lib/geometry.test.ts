import { describe, expect, it } from "vitest";
import { WHEEL, dayAngles, habitLabelPosition, polar, ringBounds } from "./geometry";

describe("geometria da roda", () => {
  it.each([7, 28, 31])("%i fatias cobrem exatamente 270°, começando no alto", (days) => {
    expect(dayAngles(1, days).a0).toBe(-90);
    expect(dayAngles(days, days).a1).toBeCloseTo(180);
    for (let d = 2; d <= days; d++) expect(dayAngles(d, days).a0).toBeCloseTo(dayAngles(d - 1, days).a1);
  });

  it("o hábito 1 é o anel de fora, e os anéis se encostam até o miolo", () => {
    expect(ringBounds(0, 8).outer).toBe(WHEEL.rOuter);
    for (let r = 1; r < 8; r++) expect(ringBounds(r, 8).outer).toBeCloseTo(ringBounds(r - 1, 8).inner);
    expect(ringBounds(7, 8).inner).toBeCloseTo(WHEEL.rInner);
  });

  it("-90° é o alto e 0° é a direita; os nomes ficam no quarto livre", () => {
    expect(polar(100, -90).x).toBeCloseTo(WHEEL.cx);
    expect(polar(100, -90).y).toBeCloseTo(WHEEL.cy - 100);
    expect(polar(100, 0).x).toBeCloseTo(WHEEL.cx + 100);
    const label = habitLabelPosition(0, 5);
    expect(label.x).toBeLessThan(WHEEL.cx);
    expect(label.y).toBeLessThan(WHEEL.cy);
  });
});
