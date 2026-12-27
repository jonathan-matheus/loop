import {
  char,
  date,
  foreignKey,
  jsonb,
  index,
  pgEnum,
  pgTable,
  primaryKey,
  smallint,
  text,
  timestamp,
  uuid,
} from "drizzle-orm/pg-core";

/**
 * PostgreSQL tables. Every row carries user_id, so the app can grow from one
 * user to many without reshaping the data. A month and everything inside it
 * (habits, marks, key goals) is deleted in cascade with the month.
 */

export const markEnum = pgEnum("mark", ["done", "fail"]);
export const goalStatusEnum = pgEnum("goal_status", ["none", "done", "fail"]);

export const users = pgTable("users", {
  id: uuid("id").primaryKey().defaultRandom(),
  email: text("email").notNull().unique(),
  passwordHash: text("password_hash").notNull(),
  motto: text("motto"),
  /** Look of the exported image (lib/imageStyle.ts); null = the default. */
  imageStyle: jsonb("image_style"),
  createdAt: timestamp("created_at", { withTimezone: true }).notNull().defaultNow(),
});

/** Only the SHA-256 of the session token is stored: a leaked table cannot be replayed as cookies. */
export const sessions = pgTable(
  "sessions",
  {
    id: text("id").primaryKey(),
    userId: uuid("user_id")
      .notNull()
      .references(() => users.id, { onDelete: "cascade" }),
    expiresAt: timestamp("expires_at", { withTimezone: true }).notNull(),
    createdAt: timestamp("created_at", { withTimezone: true }).notNull().defaultNow(),
  },
  (t) => [index("sessions_user_idx").on(t.userId)],
);

export const months = pgTable(
  "months",
  {
    userId: uuid("user_id")
      .notNull()
      .references(() => users.id, { onDelete: "cascade" }),
    key: char("key", { length: 7 }).notNull(), // "YYYY-MM"
    notes: text("notes").notNull().default(""),
    updatedAt: timestamp("updated_at", { withTimezone: true }).notNull().defaultNow(),
  },
  (t) => [primaryKey({ columns: [t.userId, t.key] })],
);

/** A habit id repeats across months: a new month copies last month's list with the same ids. */
export const habits = pgTable(
  "habits",
  {
    userId: uuid("user_id").notNull(),
    monthKey: char("month_key", { length: 7 }).notNull(),
    id: text("id").notNull(),
    name: text("name").notNull(),
    position: smallint("position").notNull(), // 0 = outer ring
    since: date("since", { mode: "string" }), // day it was created; null = since always
  },
  (t) => [
    primaryKey({ columns: [t.userId, t.monthKey, t.id] }),
    foreignKey({ columns: [t.userId, t.monthKey], foreignColumns: [months.userId, months.key] }).onDelete("cascade"),
  ],
);

export const marks = pgTable(
  "marks",
  {
    userId: uuid("user_id").notNull(),
    monthKey: char("month_key", { length: 7 }).notNull(),
    habitId: text("habit_id").notNull(),
    day: smallint("day").notNull(),
    mark: markEnum("mark").notNull(),
  },
  (t) => [
    primaryKey({ columns: [t.userId, t.monthKey, t.habitId, t.day] }),
    foreignKey({
      columns: [t.userId, t.monthKey, t.habitId],
      foreignColumns: [habits.userId, habits.monthKey, habits.id],
    }).onDelete("cascade"),
  ],
);

export const keyGoals = pgTable(
  "key_goals",
  {
    userId: uuid("user_id").notNull(),
    monthKey: char("month_key", { length: 7 }).notNull(),
    position: smallint("position").notNull(), // 0 to 4
    text: text("text").notNull().default(""),
    status: goalStatusEnum("status").notNull().default("none"),
  },
  (t) => [
    primaryKey({ columns: [t.userId, t.monthKey, t.position] }),
    foreignKey({ columns: [t.userId, t.monthKey], foreignColumns: [months.userId, months.key] }).onDelete("cascade"),
  ],
);
