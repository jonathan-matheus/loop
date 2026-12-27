import type { ImageStyle } from "./imageStyle";

/** A cell on the wheel: the habit was done (green) or missed (red). */
export type Mark = "done" | "fail";

/** Key-goal status: done (✓), failed (✗) or not decided yet (—). */
export type GoalStatus = Mark | "none";

export type Habit = {
  id: string;
  name: string;
  /** Day the habit was created ("YYYY-MM-DD"): earlier days are not expected. Absent = since always. */
  since?: string;
};

export type KeyGoal = {
  text: string;
  status: GoalStatus;
};

export type MonthData = {
  /** 1 to 8 habits; index 0 is the outer ring, like on the paper board. */
  habits: Habit[];
  /** habitId → day of month (1-31) → mark. Empty cells are simply absent. */
  marks: Record<string, Record<number, Mark>>;
  /** "Observações": free text with the month's results. */
  notes: string;
  /** "Metas chave": 0 to MAX_GOALS, in screen order. */
  keyGoals: KeyGoal[];
};

export type AppData = {
  version: 1;
  motto: string;
  /** Look of the exported image (Ajustes → Imagem para redes sociais). Absent = the default. */
  imageStyle?: ImageStyle;
  /** Keyed by "YYYY-MM". */
  months: Record<string, MonthData>;
};

export const MAX_HABITS = 8;
/** Most key goals in one month (the list grows with "Adicionar meta"). */
export const MAX_GOALS = 20;
