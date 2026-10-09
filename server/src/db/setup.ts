// Script que cria as tabelas no banco.
// Rodar uma vez com: npm run db:setup

import { readFile } from "node:fs/promises";
import { pool } from "../db.js";

// O schema.sql fica na mesma pasta deste arquivo
const schemaPath = new URL("./schema.sql", import.meta.url);
const sql = await readFile(schemaPath, "utf-8");

try {
  await pool.query(sql);
  console.log("Tabelas criadas (ou já existiam). Tudo certo!");
} catch (error) {
  console.error("Não consegui criar as tabelas:", error);
  process.exitCode = 1;
} finally {
  // Sem isso o script fica "pendurado", porque o pool mantém conexões abertas
  await pool.end();
}
