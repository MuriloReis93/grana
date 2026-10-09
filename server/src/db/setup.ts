// Script que cria as tabelas no banco.
// Rodar uma vez com: npm run db:setup
// (Em produção não precisa: o servidor já faz isso sozinho ao subir.)

import { pool } from "../db.js";
import { runMigrations } from "./migrate.js";

try {
  await runMigrations();
  console.log("Tabelas criadas (ou já existiam). Tudo certo!");
} catch (error) {
  console.error("Não consegui criar as tabelas:", error);
  process.exitCode = 1;
} finally {
  // Sem isso o script fica "pendurado", porque o pool mantém conexões abertas
  await pool.end();
}
