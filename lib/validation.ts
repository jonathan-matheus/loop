import { z } from "zod";
import { daysInMonth } from "./dates";
import { imageStyleSchema, readImageStyle } from "./imageStyle";
import { DEFAULT_MOTTO, type Action } from "./model";
import { MAX_GOALS, MAX_HABITS, type AppData } from "./types";

/**
 * Every piece of data that crosses a boundary (backup file, API request,
 * cached copy in localStorage) is checked here, field by field. Shared by the
 * browser and the server, so both reject the same things with the same message.
 */

// Error messages in Portuguese, for the API and the screens alike.
z.config(z.locales.ptBR());

export const LIMITS = {
  habitName: 40,
  notes: 5000,
  goalText: 200,
  motto: 500,
  months: 600, // 50 years
  backupBytes: 1_000_000,
} as const;

export const monthKeySchema = z.string().regex(/^\d{4}-(0[1-9]|1[0-2])$/, "Mês inválido (use AAAA-MM).");
const habitIdSchema = z.string().regex(/^[A-Za-z0-9_-]{1,64}$/, "Identificador de hábito inválido.");
const markSchema = z.enum(["done", "fail"]);
const goalStatusSchema = z.enum(["none", "done", "fail"]);
const daySchema = z.number().int().min(1).max(31);

const isoDateSchema = z.iso.date("Data inválida (use AAAA-MM-DD).");

const habitSchema = z.object({
  id: habitIdSchema,
  // may be empty for a moment while the name is being retyped in Ajustes
  name: z.string().max(LIMITS.habitName),
  since: isoDateSchema.optional(),
});

const goalIndexSchema = z.number().int().min(0).max(MAX_GOALS - 1);

const keyGoalSchema = z.object({
  text: z.string().max(LIMITS.goalText),
  status: goalStatusSchema,
});

const monthSchema = z
  .object({
    habits: z.array(habitSchema).max(MAX_HABITS),
    marks: z.record(habitIdSchema, z.record(z.string().regex(/^\d{1,2}$/), markSchema)),
    notes: z.string().max(LIMITS.notes).default(""),
    keyGoals: z.array(keyGoalSchema).max(MAX_GOALS).default([]),
  })
  .refine((m) => new Set(m.habits.map((h) => h.id)).size === m.habits.length, "Hábito repetido no mês.");

export const appDataSchema = z
  .object({
    version: z.literal(1),
    motto: z.string().max(LIMITS.motto).catch(DEFAULT_MOTTO),
    imageStyle: z.unknown().optional().transform((v) => (v === undefined ? undefined : readImageStyle(v))),
    months: z.record(monthKeySchema, monthSchema),
  })
  .superRefine((d, ctx) => {
    const keys = Object.keys(d.months);
    if (keys.length > LIMITS.months) ctx.addIssue({ code: "custom", message: "Backup com meses demais." });
    for (const key of keys) {
      const month = d.months[key];
      const days = daysInMonth(key);
      const ids = new Set(month.habits.map((h) => h.id));
      for (const [habitId, byDay] of Object.entries(month.marks)) {
        if (!ids.has(habitId)) {
          ctx.addIssue({ code: "custom", message: `Marcação de um hábito que não existe em ${key}.` });
        }
        for (const day of Object.keys(byDay)) {
          const n = Number(day);
          if (n < 1 || n > days) ctx.addIssue({ code: "custom", message: `Dia ${day} não existe em ${key}.` });
        }
      }
    }
  });

/** One user action, exactly as the reducer understands it. */
export const actionSchema = z
  .discriminatedUnion("type", [
    z.object({ type: z.literal("cycleMark"), key: monthKeySchema, habitId: habitIdSchema, day: daySchema }),
    z.object({
      type: z.literal("setMark"),
      key: monthKeySchema,
      habitId: habitIdSchema,
      day: daySchema,
      mark: markSchema.nullable(),
    }),
    z.object({ type: z.literal("setNotes"), key: monthKeySchema, notes: z.string().max(LIMITS.notes) }),
    z.object({
      type: z.literal("setGoalText"),
      key: monthKeySchema,
      index: goalIndexSchema,
      text: z.string().max(LIMITS.goalText),
    }),
    z.object({ type: z.literal("cycleGoal"), key: monthKeySchema, index: goalIndexSchema }),
    z.object({ type: z.literal("addGoal"), key: monthKeySchema }),
    z.object({ type: z.literal("removeGoal"), key: monthKeySchema, index: goalIndexSchema }),
    z.object({
      type: z.literal("addHabit"),
      key: monthKeySchema,
      habitId: habitIdSchema,
      name: z.string().max(LIMITS.habitName),
      since: isoDateSchema.optional(),
    }),
    z.object({
      type: z.literal("renameHabit"),
      key: monthKeySchema,
      habitId: habitIdSchema,
      name: z.string().max(LIMITS.habitName),
    }),
    z.object({
      type: z.literal("moveHabit"),
      key: monthKeySchema,
      habitId: habitIdSchema,
      delta: z.union([z.literal(-1), z.literal(1)]),
    }),
    z.object({ type: z.literal("removeHabit"), key: monthKeySchema, habitId: habitIdSchema }),
    z.object({ type: z.literal("closeDays"), today: isoDateSchema }),
    z.object({ type: z.literal("setMotto"), motto: z.string().max(LIMITS.motto) }),
    z.object({ type: z.literal("setImageStyle"), style: imageStyleSchema }),
    z.object({ type: z.literal("replaceAll"), data: appDataSchema }),
  ])
  .superRefine((a, ctx) => {
    if ("day" in a && a.day > daysInMonth(a.key)) {
      ctx.addIssue({ code: "custom", message: `Dia ${a.day} não existe em ${a.key}.` });
    }
  });

function firstMessage(error: z.ZodError): string {
  return error.issues[0]?.message ?? "Dados inválidos.";
}

/** Accepts a parsed backup file and returns valid AppData, or throws with a message in Portuguese. */
export function validateBackup(raw: unknown): AppData {
  const head = raw as { version?: unknown; months?: unknown } | null;
  if (!head || typeof head !== "object" || head.version !== 1 || typeof head.months !== "object") {
    throw new Error("Arquivo não é um backup do Loop.");
  }
  const result = appDataSchema.safeParse(raw);
  if (!result.success) throw new Error(`Backup inválido: ${firstMessage(result.error)}`);
  return result.data as AppData;
}

/** Parses an action sent to the API. Returns the action or a message in Portuguese. */
export function parseAction(raw: unknown): { ok: true; action: Action } | { ok: false; error: string } {
  const result = actionSchema.safeParse(raw);
  return result.success ? { ok: true, action: result.data as Action } : { ok: false, error: firstMessage(result.error) };
}
