import { describe, expect, it } from "vitest";
import { isSameOrigin, readJson, readText } from "./http";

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

describe("readText", () => {
  /** A body sent in pieces, without Content-Length; counts how many pieces were read. */
  function chunked(pieces: number, size: number) {
    const state = { sent: 0, cancelled: false };
    const body = new ReadableStream<Uint8Array>(
      {
        pull(controller) {
          if (state.sent === pieces) return controller.close();
          state.sent++;
          controller.enqueue(new Uint8Array(size).fill(97));
        },
        cancel() {
          state.cancelled = true;
        },
      },
      { highWaterMark: 0 },
    );
    const request = new Request("http://loop.test/api", { method: "POST", body, duplex: "half" } as RequestInit);
    return { request, state };
  }

  it("para de ler no limite, mesmo sem Content-Length", async () => {
    const { request, state } = chunked(1_000, 10);
    expect(await readText(request, 100)).toBeUndefined();
    expect(state.sent).toBeLessThan(20);
    expect(state.cancelled).toBe(true);
  });

  it("aceita exatamente o limite, e o corpo vazio", async () => {
    expect(await readText(chunked(10, 10).request, 100)).toBe("a".repeat(100));
    expect(await readText(new Request("http://loop.test/api", { method: "POST" }), 100)).toBe("");
  });

  it("conta bytes, não letras, e junta um acento cortado entre dois pedaços", async () => {
    expect(await readText(req({}, "é".repeat(60)), 100)).toBeUndefined();
    const [a, b] = new TextEncoder().encode("é");
    const body = new ReadableStream<Uint8Array>({
      start(controller) {
        controller.enqueue(new Uint8Array([a]));
        controller.enqueue(new Uint8Array([b]));
        controller.close();
      },
    });
    expect(await readText(new Request("http://loop.test/api", { method: "POST", body, duplex: "half" } as RequestInit), 100)).toBe("é");
  });
});
