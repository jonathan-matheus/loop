#!/usr/bin/env node
/**
 * Creates the Loop user, or changes the password of an existing one.
 *
 *   node scripts/set-user.mjs voce@exemplo.com
 *
 * The password is read from the terminal (hidden) or, for automation, from
 * the LOOP_PASSWORD environment variable. Needs DATABASE_URL and the schema
 * already migrated (start the app once first).
 */
import { hash } from "@node-rs/argon2";
import pg from "pg";

const email = (process.argv[2] ?? "").trim().toLowerCase();
if (!/^[^@\s]+@[^@\s]+$/.test(email)) {
  console.error("Uso: node scripts/set-user.mjs <email>");
  process.exit(1);
}
if (!process.env.DATABASE_URL) {
  console.error("DATABASE_URL não definida.");
  process.exit(1);
}

async function askHidden(question) {
  const { stdin, stdout } = process;
  if (!stdin.isTTY) {
    let data = "";
    for await (const chunk of stdin) data += chunk;
    return data.split("\n")[0];
  }
  stdout.write(question);
  stdin.setRawMode(true);
  stdin.resume();
  stdin.setEncoding("utf8");
  return new Promise((resolve) => {
    let value = "";
    const onData = (ch) => {
      if (ch === "\r" || ch === "\n" || ch === "\u0004") {
        stdin.setRawMode(false);
        stdin.pause();
        stdin.off("data", onData);
        stdout.write("\n");
        resolve(value);
      } else if (ch === "\u0003") {
        process.exit(130);
      } else if (ch === "\u007f") {
        value = value.slice(0, -1);
      } else {
        value += ch;
      }
    };
    stdin.on("data", onData);
  });
}

let password = process.env.LOOP_PASSWORD;
if (!password) {
  password = await askHidden("Senha (mín. 12 caracteres): ");
  const again = await askHidden("Repita a senha: ");
  if (password !== again) {
    console.error("As senhas não conferem.");
    process.exit(1);
  }
}
if (password.length < 12) {
  console.error("Senha curta: use pelo menos 12 caracteres.");
  process.exit(1);
}

const client = new pg.Client({ connectionString: process.env.DATABASE_URL });
await client.connect();
try {
  const passwordHash = await hash(password);
  const { rows } = await client.query(
    `INSERT INTO users (email, password_hash) VALUES ($1, $2)
     ON CONFLICT (email) DO UPDATE SET password_hash = EXCLUDED.password_hash
     RETURNING (xmax = 0) AS created`,
    [email, passwordHash],
  );
  if (!rows[0].created) {
    // new password: every open session of this user is logged out
    await client.query(`DELETE FROM sessions WHERE user_id = (SELECT id FROM users WHERE email = $1)`, [email]);
  }
  console.log(rows[0].created ? `Usuário ${email} criado.` : `Senha de ${email} trocada; sessões encerradas.`);
} finally {
  await client.end();
}
