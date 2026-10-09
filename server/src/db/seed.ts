// Cria (ou recria) a conta demo no banco local.
// Rodar com: npm run db:seed

import { pool } from "../db.js";
import { DEMO_EMAIL, DEMO_PASSWORD, resetDemoAccount } from "./demo.js";

try {
  await resetDemoAccount();
  console.log(`Pronto! Entre com ${DEMO_EMAIL} / ${DEMO_PASSWORD}`);
} catch (error) {
  console.error("Falhou ao criar os dados de exemplo:", error);
  process.exitCode = 1;
} finally {
  await pool.end();
}
