import { readFile } from "node:fs/promises";
import { pool } from "../db.js";

/**
 * Cria as tabelas que ainda não existem.
 * Como o schema.sql usa "IF NOT EXISTS" em tudo, dá pra chamar isso
 * toda vez que o servidor sobe, sem medo de apagar nada.
 */
export async function runMigrations() {
  // O build copia o schema.sql para dist/db, então ele sempre está do lado deste arquivo
  const schemaPath = new URL("./schema.sql", import.meta.url);
  const sql = await readFile(schemaPath, "utf-8");
  await pool.query(sql);
}
