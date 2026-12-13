-- Metas chave deixam de ser 5 casas fixas (v0.6.0): apaga as casas vazias
-- (sem texto e sem resultado) e renumera as que sobram a partir de 0.
DELETE FROM "key_goals" WHERE btrim("text") = '' AND "status" = 'none';--> statement-breakpoint
UPDATE "key_goals" k SET "position" = -1 - r.rn
FROM (
  SELECT "user_id", "month_key", "position",
         row_number() OVER (PARTITION BY "user_id", "month_key" ORDER BY "position") - 1 AS rn
  FROM "key_goals"
) r
WHERE k."user_id" = r."user_id" AND k."month_key" = r."month_key" AND k."position" = r."position";--> statement-breakpoint
UPDATE "key_goals" SET "position" = -1 - "position";
