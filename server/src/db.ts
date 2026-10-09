import "dotenv/config";
import pg from "pg";

// O Postgres devolve colunas DATE como objeto Date do JavaScript, e aí entra fuso horário
// no meio: "2026-10-01" pode virar "2026-09-30T21:00" aqui no Brasil.
// Pedindo a data como texto puro (tipo 1082 = DATE), ela chega exatamente como está no banco.
pg.types.setTypeParser(1082, (value) => value);

// Pool = um conjunto de conexões reaproveitadas.
// Abrir uma conexão nova a cada requisição seria bem mais lento.
export const pool = new pg.Pool({
  connectionString: process.env.DATABASE_URL,
});
