import { describe, expect, it } from "vitest";
import { isSameOrigin, readJson } from "./http";

const req = (headers: Record<string, string>, body = "{}") =>
  new Request("http://loop.test/api", { method: "POST", headers: { host: "loop.test", ...headers }, body });

describe("isSameOrigin (proteção contra CSRF)", () => {
  it("aceita o próprio site e clientes que não são navegador", () => {
    expect(isSameOrigin(req({ origin: "http://loop.test", "sec-fetch-site": "same-origin" }))).toBe(true);
    expect(isSameOrigin(req({}))).toBe(true);
  });

  it("atrás do proxy, compara com x-forwarded-host", () => {
    expect(isSameOrigin(req({ host: "127.0.0.1:8080", "x-forwarded-host": "loop.test", origin: "https://loop.test" }))).toBe(true);
  });

  it("recusa outro site, subdomínio e origem inválida", () => {
    expect(isSameOrigin(req({ origin: "http://mau.test" }))).toBe(false);
    expect(isSameOrigin(req({ origin: "http://x.loop.test" }))).toBe(false);
    expect(isSameOrigin(req({ origin: "null" }))).toBe(false);
    expect(isSameOrigin(req({ "sec-fetch-site": "cross-site" }))).toBe(false);
  });
});

describe("readJson", () => {
  it("lê o JSON e devolve undefined se for inválido ou grande demais", async () => {
    expect(await readJson(req({}, '{"a":1}'), 100)).toEqual({ a: 1 });
    expect(await readJson(req({}, "{a"), 100)).toBeUndefined();
    expect(await readJson(req({}, JSON.stringify("x".repeat(200))), 100)).toBeUndefined();
    expect(await readJson(req({ "content-length": "999" }), 100)).toBeUndefined();
  });
});
