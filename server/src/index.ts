import "dotenv/config";
import { app } from "./app.js";
import { resetDemoAccount } from "./db/demo.js";
import { runMigrations } from "./db/migrate.js";
import { getJwtSecret } from "./middleware/auth.js";

// Se faltar o segredo do JWT, prefiro que o servidor nem suba
// do que descobrir isso só quando alguém tentar fazer login
getJwtSecret();

// Garante que as tabelas existem antes de aceitar qualquer requisição
await runMigrations();

// No ar (Render), a variável SEED_DEMO=true deixa a conta demo sempre pronta pra quem visitar
if (process.env.SEED_DEMO === "true") {
  await resetDemoAccount();
  console.log("Conta demo recriada");
}

const port = Number(process.env.PORT ?? 3333);

app.listen(port, () => {
  console.log(`API do Grana rodando em http://localhost:${port}`);
});
