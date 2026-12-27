import { readFileSync } from "node:fs";
import { describe, expect, it } from "vitest";
import { LOGO_RINGS, iconSvg } from "./iconSvg";

describe("ícone", () => {
  it("o favicon e o ícone do app usam o mesmo desenho do logo", () => {
    const favicon = readFileSync("public/favicon.svg", "utf8");
    for (const ring of LOGO_RINGS) {
      expect(favicon).toContain(ring);
      expect(iconSvg()).toContain(ring);
    }
  });
});
