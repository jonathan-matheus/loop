"use client";

import { useState, useSyncExternalStore } from "react";
import { reload, useData } from "@/lib/store";
import { validateBackup } from "@/lib/validation";

/**
 * Before the database, everything lived in this browser's localStorage under
 * "loop:v1". If that copy is still here, offer to send it to the server (only
 * when the server is still empty) or to download it, then remove it.
 */
const LEGACY_KEY = "loop:v1";
const noop = () => () => {};

export default function LegacyData() {
  const raw = useSyncExternalStore(noop, () => localStorage.getItem(LEGACY_KEY), () => null);
  const data = useData();
  const [hidden, setHidden] = useState(false);
  const [message, setMessage] = useState<string | null>(null);
  if (!raw || hidden || !data) return null;

  let legacy;
  try {
    legacy = validateBackup(JSON.parse(raw));
  } catch {
    return null;
  }
  const count = Object.keys(legacy.months).length;
  if (!count) return null;
  const serverEmpty = Object.keys(data.months).length === 0;

  function forget() {
    localStorage.removeItem(LEGACY_KEY);
    setHidden(true);
  }

  async function upload() {
    const res = await fetch("/api/backup", {
      method: "PUT",
      headers: { "Content-Type": "application/json" },
      body: raw,
    }).catch(() => null);
    if (!res?.ok) return setMessage("Não foi possível enviar. Tente de novo.");
    forget();
    await reload();
  }

  function download() {
    const a = document.createElement("a");
    a.href = URL.createObjectURL(new Blob([raw!], { type: "application/json" }));
    a.download = "loop-dados-deste-aparelho.json";
    a.click();
    URL.revokeObjectURL(a.href);
  }

  return (
    <aside role="alert" className="mx-auto mb-5 max-w-xl space-y-2 rounded-xl border border-done/50 bg-surface p-4 text-sm">
      <p>
        Este aparelho ainda tem <strong>{count} mês(es)</strong> salvos da versão antiga do Loop, que guardava tudo só no
        navegador.
      </p>
      {serverEmpty ? (
        <div className="flex flex-wrap gap-2">
          <button type="button" onClick={upload} className="rounded-lg bg-done px-3 py-1.5 font-semibold text-white">
            Enviar para o servidor
          </button>
          <button type="button" onClick={download} className="rounded-lg border border-grid/30 px-3 py-1.5">
            Baixar arquivo
          </button>
        </div>
      ) : (
        <>
          <p className="text-ink-soft">
            O servidor já tem dados, então nada foi misturado. Baixe o arquivo e, se quiser, importe-o em Ajustes.
          </p>
          <div className="flex flex-wrap gap-2">
            <button type="button" onClick={download} className="rounded-lg bg-bar px-3 py-1.5 font-semibold text-bar-ink">
              Baixar arquivo
            </button>
            <button type="button" onClick={forget} className="rounded-lg border border-grid/30 px-3 py-1.5">
              Já guardei, apagar deste aparelho
            </button>
          </div>
        </>
      )}
      {message && <p className="font-medium text-fail">{message}</p>}
    </aside>
  );
}
