import { createHash } from "node:crypto";
import { eq } from "drizzle-orm";
import { afterAll, beforeAll, beforeEach, describe, expect, it, vi } from "vitest";
import { POST as postAction } from "@/app/api/actions/route";
import { POST as login } from "@/app/api/auth/login/route";
import { POST as logout } from "@/app/api/auth/logout/route";
import { GET as me } from "@/app/api/auth/me/route";
import { PUT as putBackup } from "@/app/api/backup/route";
import { GET as getData } from "@/app/api/data/route";
import { SESSION_COOKIE, hashPassword } from "./auth";
import { getDb } from "./db";
import { sessions, users } from "./schema";

/** The route handlers called directly, with the real PostgreSQL and a fake cookie jar. */
const jar = vi.hoisted(() => new Map<string, { value: string; options?: Record<string, unknown> }>());
vi.mock("next/headers", () => ({
  cookies: async () => ({
    get: (name: string) => jar.get(name),
    set: (name: string, value: string, options: Record<string, unknown>) => void jar.set(name, { value, options }),
    delete: (name: string) => void jar.delete(name),
  }),
}));

const DAY = 86_400_000;
const EMAIL = `api-${Date.now()}@loop.test`;
const PASSWORD = "senha-de-teste-123";
let ip = 0;

function post(body: unknown, headers: Record<string, string> = {}) {
  return new Request("http://loop.test/api", {
    method: "POST",
    headers: { host: "loop.test", "content-type": "application/json", "x-forwarded-for": `10.0.0.${ip}`, ...headers },
    body: typeof body === "string" ? body : JSON.stringify(body),
  });
}
const enter = (password = PASSWORD, email = EMAIL) => login(post({ email, password }));

describe.skipIf(!process.env.DATABASE_URL)("API (PostgreSQL)", () => {
  let userId = "";
  const mySessions = () => getDb().select().from(sessions).where(eq(sessions.userId, userId));

  beforeAll(async () => {
    const [u] = await getDb()
      .insert(users)
      .values({ email: EMAIL, passwordHash: await hashPassword(PASSWORD) })
      .returning({ id: users.id });
    userId = u.id;
  });

  beforeEach(async () => {
    jar.clear();
    ip++; // each test has its own failure counter by IP
    await getDb().delete(sessions).where(eq(sessions.userId, userId));
  });

  afterAll(async () => {
    if (userId) await getDb().delete(users).where(eq(users.id, userId));
  });

  it("login certo cria um cookie httpOnly, e o banco guarda só o hash do token", async () => {
    expect((await enter(PASSWORD, `  ${EMAIL.toUpperCase()} `)).status).toBe(200);
    const cookie = jar.get(SESSION_COOKIE)!;
    expect(cookie.options).toMatchObject({ httpOnly: true, sameSite: "lax", path: "/" });
    const [row] = await mySessions();
    expect(row.id).toBe(createHash("sha256").update(cookie.value).digest("hex"));
    expect(await (await me()).json()).toEqual({ email: EMAIL });
  });

  it("senha errada e e-mail inexistente dão a mesma resposta 401, sem cookie", async () => {
    const wrong = await enter("errada");
    const unknown = await enter("errada", `ninguem-${EMAIL}`);
    expect([wrong.status, unknown.status]).toEqual([401, 401]);
    expect(await wrong.json()).toEqual(await unknown.json());
    expect(jar.size).toBe(0);
    await enter(); // clears the failure counter of this e-mail
  });

  it("5 senhas erradas bloqueiam o e-mail, até com a senha certa", async () => {
    const email = `bloqueio-${EMAIL}`;
    const [u] = await getDb()
      .insert(users)
      .values({ email, passwordHash: await hashPassword(PASSWORD) })
      .returning({ id: users.id });
    try {
      for (let i = 0; i < 5; i++) expect((await enter("errada", email)).status).toBe(401);
      const res = await enter(PASSWORD, email);
      expect(res.status).toBe(429);
      expect(Number(res.headers.get("Retry-After"))).toBeGreaterThan(0);
      expect(jar.size).toBe(0);
    } finally {
      await getDb().delete(users).where(eq(users.id, u.id));
    }
  });

  it("formulário sem JavaScript responde com redirecionamento 303", async () => {
    const form = { "content-type": "application/x-www-form-urlencoded" };
    const ok = await login(post(new URLSearchParams({ email: EMAIL, password: PASSWORD }).toString(), form));
    expect([ok.status, ok.headers.get("location")]).toEqual([303, "http://loop.test/"]);
    const bad = await login(post(new URLSearchParams({ email: EMAIL, password: "errada" }).toString(), form));
    expect([bad.status, bad.headers.get("location")]).toEqual([303, "http://loop.test/login?erro=credenciais"]);
    await enter();
  });

  it("login com corpo grande demais é recusado, em JSON e em formulário", async () => {
    const form = { "content-type": "application/x-www-form-urlencoded" };
    expect((await login(post({ email: EMAIL, password: PASSWORD, extra: "x".repeat(5_000) }))).status).toBe(400);
    const res = await login(post(`email=${EMAIL}&password=${PASSWORD}&extra=${"x".repeat(5_000)}`, form));
    expect([res.status, res.headers.get("location")]).toEqual([303, "http://loop.test/login?erro=dados"]);
    expect(jar.size).toBe(0);
  });

  it("sem sessão, com cookie forjado ou com sessão vencida: 401, e o cookie sai", async () => {
    expect((await getData()).status).toBe(401);
    jar.set(SESSION_COOKIE, { value: "forjado" });
    expect((await getData()).status).toBe(401);
    expect(jar.has(SESSION_COOKIE)).toBe(false);

    await enter();
    await getDb().update(sessions).set({ expiresAt: new Date(Date.now() - 1000) }).where(eq(sessions.userId, userId));
    expect((await getData()).status).toBe(401);
    expect(jar.has(SESSION_COOKIE)).toBe(false);
  });

  it("sessão perto de vencer é renovada para 30 dias", async () => {
    await enter();
    await getDb().update(sessions).set({ expiresAt: new Date(Date.now() + 5 * DAY) }).where(eq(sessions.userId, userId));
    expect((await getData()).status).toBe(200);
    const [row] = await mySessions();
    expect(row.expiresAt.getTime()).toBeGreaterThan(Date.now() + 29 * DAY);
  });

  it("sair apaga a sessão no banco e o cookie", async () => {
    await enter();
    expect((await logout(post({}))).status).toBe(200);
    expect(await mySessions()).toHaveLength(0);
    expect(jar.has(SESSION_COOKIE)).toBe(false);
  });

  it("ação válida é salva; inválida dá 400 e não muda nada", async () => {
    await enter();
    const add = { type: "addHabit", key: "2026-12", habitId: "h", name: "Treino" };
    expect((await postAction(post({ action: add }))).status).toBe(200);
    const before = await (await getData()).json();
    expect(before.months["2026-12"].habits).toEqual([{ id: "h", name: "Treino" }]);
    const badDay = { type: "cycleMark", key: "2026-12", habitId: "h", day: 32 };
    expect((await postAction(post({ action: badDay }))).status).toBe(400);
    expect((await postAction(post("{quebrado"))).status).toBe(400);
    expect(await (await getData()).json()).toEqual(before);
  });

  it("fechar os dias: recusa data adiantada, para um relógio errado não estragar o mês", async () => {
    await enter();
    const close = (today: string) => postAction(post({ action: { type: "closeDays", today } }));
    expect((await close(new Date(Date.now() + 3 * DAY).toISOString().slice(0, 10))).status).toBe(400);
    expect((await close(new Date().toISOString().slice(0, 10))).status).toBe(200);
  });

  it("toda rota que grava recusa outro site com 403", async () => {
    await enter();
    const evil = () => post({ email: EMAIL, password: PASSWORD }, { origin: "http://mau.test" });
    for (const route of [login, logout, postAction, putBackup]) expect((await route(evil())).status).toBe(403);
    expect(await mySessions()).toHaveLength(1); // the logout did not go through
  });
});
