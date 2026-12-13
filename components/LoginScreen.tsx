"use client";

import { useState, useSyncExternalStore, type FormEvent } from "react";
import { Card, PageHeader } from "./ui";

/** Messages for ?erro=… (set by the API when the form was posted without JavaScript). */
const ERRORS: Record<string, string> = {
  credenciais: "E-mail ou senha incorretos.",
  bloqueado: "Muitas tentativas. Tente de novo em alguns minutos.",
  dados: "Informe e-mail e senha.",
  origem: "Origem não permitida.",
};
const noop = () => () => {};

const field = "block w-full rounded-lg border border-grid/25 bg-paper px-3 py-2.5 outline-none focus:border-done";

export default function LoginScreen() {
  const [error, setError] = useState<string | null>(null);
  const urlError = useSyncExternalStore(
    noop,
    () => ERRORS[new URLSearchParams(window.location.search).get("erro") ?? ""] ?? null,
    () => null,
  );
  const shown = error ?? urlError;
  const [busy, setBusy] = useState(false);

  async function submit(e: FormEvent<HTMLFormElement>) {
    e.preventDefault();
    const form = new FormData(e.currentTarget);
    setBusy(true);
    setError(null);
    try {
      const res = await fetch("/api/auth/login", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ email: form.get("email"), password: form.get("password") }),
      });
      if (res.ok) {
        window.location.replace("/");
        return;
      }
      const body = (await res.json().catch(() => null)) as { error?: string } | null;
      setError(body?.error ?? "Não foi possível entrar.");
    } catch {
      setError("Sem conexão com o servidor.");
    }
    setBusy(false);
  }

  return (
    <main className="mx-auto max-w-sm pt-10">
      <PageHeader title="Entrar" />
      <Card>
        {/* method/action make it work even before JavaScript loads (password never in the URL) */}
        <form method="post" action="/api/auth/login" onSubmit={submit} className="space-y-4 p-4">
          <label className="block space-y-1 text-sm font-medium">
            <span>E-mail</span>
            <input name="email" type="email" autoComplete="username" required maxLength={254} className={field} />
          </label>
          <label className="block space-y-1 text-sm font-medium">
            <span>Senha</span>
            <input name="password" type="password" autoComplete="current-password" required maxLength={256} className={field} />
          </label>
          {shown && (
            <p role="alert" className="text-sm font-medium text-fail">
              {shown}
            </p>
          )}
          <button type="submit" disabled={busy} className="w-full rounded-lg bg-done py-2.5 font-semibold text-white disabled:opacity-50">
            {busy ? "Entrando…" : "Entrar"}
          </button>
        </form>
      </Card>
    </main>
  );
}
