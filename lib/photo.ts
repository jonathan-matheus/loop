"use client";

import { useSyncExternalStore } from "react";

/**
 * The background photo of the image templates "Foto · …". It stays on this
 * device only (IndexedDB), never goes to the server or the backup: it is heavy
 * and personal. When chosen it is decoded with the right orientation, reduced
 * to at most MAX_SIDE px and saved again as JPEG, which also drops the camera's
 * metadata (EXIF, GPS location).
 */

const DB = "loop-fotos";
const STORE = "fotos";
const KEY = "fundo";
export const MAX_SIDE = 2160;
export const MAX_FILE_BYTES = 30 * 1024 * 1024;

function open(): Promise<IDBDatabase> {
  return new Promise((resolve, reject) => {
    const req = indexedDB.open(DB, 1);
    req.onupgradeneeded = () => req.result.createObjectStore(STORE);
    req.onsuccess = () => resolve(req.result);
    req.onerror = () => reject(req.error);
  });
}

async function tx<T>(mode: IDBTransactionMode, run: (s: IDBObjectStore) => IDBRequest<T>): Promise<T> {
  const db = await open();
  try {
    return await new Promise<T>((resolve, reject) => {
      const req = run(db.transaction(STORE, mode).objectStore(STORE));
      req.onsuccess = () => resolve(req.result);
      req.onerror = () => reject(req.error);
    });
  } finally {
    db.close();
  }
}

/* ---------- a tiny store, so the screens redraw when the photo changes ---------- */

let version = 0;
const listeners = new Set<() => void>();
function changed() {
  version++;
  cached = undefined;
  listeners.forEach((l) => l());
}

/** Changes every time the photo is saved or removed (use it as an effect dependency). */
export function usePhotoVersion(): number {
  return useSyncExternalStore(
    (l) => {
      listeners.add(l);
      return () => listeners.delete(l);
    },
    () => version,
    () => 0,
  );
}

let cached: Promise<ImageBitmap | null> | undefined;

/** The saved photo, ready to draw (null when there is none or the browser has no IndexedDB). */
export function loadPhoto(): Promise<ImageBitmap | null> {
  cached ??= (async () => {
    try {
      const blob = await tx<Blob | undefined>("readonly", (s) => s.get(KEY));
      return blob ? await createImageBitmap(blob) : null;
    } catch {
      return null;
    }
  })();
  return cached;
}

/** Reduces and saves the chosen file. Throws an Error with a message for the screen. */
export async function savePhoto(file: File): Promise<void> {
  if (!file.type.startsWith("image/")) throw new Error("Escolha um arquivo de imagem (JPG, PNG, HEIC…).");
  if (file.size > MAX_FILE_BYTES) throw new Error("Foto grande demais (máximo 30 MB).");

  let bitmap: ImageBitmap;
  try {
    bitmap = await createImageBitmap(file, { imageOrientation: "from-image" });
  } catch {
    throw new Error("Este navegador não conseguiu abrir a foto. Tente um JPG ou PNG.");
  }
  const scale = Math.min(1, MAX_SIDE / Math.max(bitmap.width, bitmap.height));
  const canvas = document.createElement("canvas");
  canvas.width = Math.round(bitmap.width * scale);
  canvas.height = Math.round(bitmap.height * scale);
  canvas.getContext("2d")!.drawImage(bitmap, 0, 0, canvas.width, canvas.height);
  bitmap.close();

  const blob = await new Promise<Blob | null>((r) => canvas.toBlob(r, "image/jpeg", 0.9));
  if (!blob) throw new Error("Falha ao preparar a foto.");
  await tx("readwrite", (s) => s.put(blob, KEY));
  changed();
}

export async function removePhoto(): Promise<void> {
  await tx("readwrite", (s) => s.delete(KEY)).catch(() => {});
  changed();
}
