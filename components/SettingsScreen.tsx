"use client";

import { useEffect, useRef, useState, type FormEvent } from "react";
import { monthLabel, splitIsoDate } from "@/lib/dates";
import { newId, resolveMonth } from "@/lib/model";
import { dispatch, logout, reload, useData, useToday, useViewKey } from "@/lib/store";
import type { AppData } from "@/lib/types";
import { LIMITS, validateBackup } from "@/lib/validation";
import { MAX_HABITS } from "@/lib/types";
import ImageStyleSettings from "./ImageStyleSettings";
import MonthNav from "./MonthNav";
import { Card, PageHeader, Skeleton } from "./ui";

const SUGGESTIONS = ["Duolingo", "Origamid", "Faculdade", "Treino", "Ler 30 pág", "Dormir 23h", "Sem redes"];

const iconBtn =
  "grid h-9 w-9 place-items-center rounded-lg border border-grid/25 text-ink-soft hover:bg-future disabled:opacity-30";

export default function SettingsScreen() {
  const data = useData();
  const todayIso = useToday();
  const key = useViewKey();
  const [name, setName] = useState("");
  const [confirmId, setConfirmId] = useState<string | null>(null);
  const [message, setMessage] = useState<string | null>(null);
  const [pendingImport, setPendingImport] = useState<AppData | null>(null);
  const [email, setEmail] = useState<string | null>(null);
  const fileRef = useRef<HTMLInputElement>(null);

  useEffect(() => {
    fetch("/api/auth/me")
      .then((r) => (r.ok ? r.json() : null))
      .then((me: { email?: string } | null) => setEmail(me?.email ?? null))
      .catch(() => {});
  }, []);

  if (!data || !todayIso || !key) return <Skeleton />;
  const month = resolveMonth(data, key);
  const full = month.habits.length >= MAX_HABITS;

  function add(e?: FormEvent, value = name) {
    e?.preventDefault();
    dispatch({ type: "addHabit", key: key!, habitId: newId(), name: value });
    setName("");
  }

  /** Reads and checks the file; nothing changes until the user confirms. */
  async function chooseBackup(file: File) {
    setPendingImport(null);
    if (file.size > LIMITS.backupBytes) return setMessage("Arquivo grande demais para um backup do Loop.");
    try {
      setPendingImport(validateBackup(JSON.parse(await file.text())));
      setMessage(null);
    } catch (err) {
      setMessage(err instanceof Error && !(err instanceof SyntaxError) ? err.message : "Não foi possível ler o arquivo.");
    }
  }

  async function confirmImport() {
    if (!pendingImport) return;
    const res = await fetch("/api/backup", {
      method: "PUT",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify(pendingImport),
    }).catch(() => null);
    const body = (await res?.json().catch(() => null)) as { months?: number; error?: string } | null;
    setPendingImport(null);
    if (!res?.ok) return setMessage(body?.error ?? "Sem conexão: o backup não foi importado.");
    await reload();
    setMessage(`Backup importado: ${body?.months ?? 0} mês(es).`);
  }

  return (
    <main className="mx-auto max-w-xl space-y-6">
      <PageHeader title="Ajustes" />

      <Card>
        <h2 className="board-bar">Hábitos do mês</h2>
        <div className="space-y-4 p-4">
          <MonthNav monthKey={key} todayKey={splitIsoDate(todayIso).key} />
          <p className="text-sm text-ink-soft">
            Valem para {monthLabel(key)}. Um mês novo começa com a lista do mês anterior. O hábito 1 é o anel de fora.
          </p>

          <ol className="space-y-2">
            {month.habits.map((h, i) => (
              <li key={h.id} className="flex items-center gap-2">
                <span className="w-5 text-sm font-bold text-ink-soft">{i + 1}.</span>
                <input
                  value={h.name}
                  maxLength={LIMITS.habitName}
                  onChange={(e) => dispatch({ type: "renameHabit", key, habitId: h.id, name: e.target.value })}
                  aria-label={`Nome do hábito ${i + 1}`}
                  className="min-w-0 flex-1 rounded-lg border border-grid/25 bg-surface px-3 py-2"
                />
                <button type="button" className={iconBtn} aria-label="Subir" disabled={i === 0} onClick={() => dispatch({ type: "moveHabit", key, habitId: h.id, delta: -1 })}>
                  ↑
                </button>
                <button type="button" className={iconBtn} aria-label="Descer" disabled={i === month.habits.length - 1} onClick={() => dispatch({ type: "moveHabit", key, habitId: h.id, delta: 1 })}>
                  ↓
                </button>
                {confirmId === h.id ? (
                  <button
                    type="button"
                    className="h-9 rounded-lg bg-fail px-2 text-xs font-semibold text-white"
                    onClick={() => {
                      dispatch({ type: "removeHabit", key, habitId: h.id });
                      setConfirmId(null);
                    }}
                  >
                    Apagar?
                  </button>
                ) : (
                  <button type="button" className={iconBtn} aria-label={`Remover ${h.name}`} onClick={() => setConfirmId(h.id)}>
                    ✕
                  </button>
                )}
              </li>
            ))}
          </ol>

          {full ? (
            <p className="text-sm text-ink-soft">Limite de {MAX_HABITS} hábitos, como no quadro.</p>
          ) : (
            <>
              <form onSubmit={add} className="flex gap-2">
                <input
                  value={name}
                  onChange={(e) => setName(e.target.value)}
                  placeholder="Novo hábito"
                  maxLength={LIMITS.habitName}
                  className="min-w-0 flex-1 rounded-lg border border-grid/25 bg-surface px-3 py-2"
                />
                <button type="submit" disabled={!name.trim()} className="rounded-lg bg-done px-4 font-semibold text-white disabled:opacity-40">
                  Adicionar
                </button>
              </form>
              <div className="flex flex-wrap gap-2">
                {SUGGESTIONS.filter((s) => !month.habits.some((h) => h.name === s)).map((s) => (
                  <button key={s} type="button" onClick={() => add(undefined, s)} className="rounded-full border border-grid/25 px-3 py-1 text-sm hover:bg-future">
                    + {s}
                  </button>
                ))}
              </div>
            </>
          )}
        </div>
      </Card>

      <Card>
        <h2 className="board-bar">Frase do rodapé</h2>
        <textarea
          value={data.motto}
          maxLength={LIMITS.motto}
          onChange={(e) => dispatch({ type: "setMotto", motto: e.target.value })}
          rows={3}
          className="block w-full resize-y bg-surface p-4 text-sm outline-none"
        />
      </Card>

      <ImageStyleSettings data={data} monthKey={key} todayIso={todayIso} />

      <Card>
        <h2 className="board-bar">Backup</h2>
        <div className="space-y-3 p-4">
          <p className="text-sm text-ink-soft">
            Os dados ficam salvos no servidor. O backup baixa tudo num arquivo .json; importar um backup substitui todos os
            dados atuais.
          </p>
          <div className="flex flex-wrap gap-2">
            <a href="/api/backup" download className="rounded-lg bg-bar px-4 py-2.5 text-sm font-semibold text-bar-ink">
              Exportar backup (.json)
            </a>
            <button type="button" onClick={() => fileRef.current?.click()} className="rounded-lg border border-grid/30 px-4 py-2.5 text-sm font-semibold">
              Importar backup
            </button>
            <input
              ref={fileRef}
              type="file"
              accept="application/json,.json"
              hidden
              onChange={(e) => {
                const file = e.target.files?.[0];
                if (file) chooseBackup(file);
                e.target.value = "";
              }}
            />
          </div>
          {pendingImport && (
            <div role="alert" className="space-y-2 rounded-lg border border-fail/40 p-3 text-sm">
              <p>
                Substituir <strong>todos</strong> os dados atuais pelos {Object.keys(pendingImport.months).length} mês(es)
                do arquivo? Não dá para desfazer.
              </p>
              <div className="flex gap-2">
                <button type="button" onClick={confirmImport} className="rounded-lg bg-fail px-3 py-1.5 font-semibold text-white">
                  Substituir
                </button>
                <button type="button" onClick={() => setPendingImport(null)} className="rounded-lg border border-grid/30 px-3 py-1.5">
                  Cancelar
                </button>
              </div>
            </div>
          )}
          {message && <p role="status" className="text-sm font-medium">{message}</p>}
        </div>
      </Card>

      <Card>
        <h2 className="board-bar">Conta</h2>
        <div className="flex items-center justify-between gap-3 p-4 text-sm">
          <span className="truncate text-ink-soft">{email ?? "…"}</span>
          <button type="button" onClick={() => logout()} className="rounded-lg border border-grid/30 px-4 py-2 font-semibold">
            Sair
          </button>
        </div>
      </Card>
    </main>
  );
}
