import "dotenv/config";
import { app } from "./app.js";
import { getJwtSecret } from "./middleware/auth.js";

// Se faltar o segredo do JWT, prefiro que o servidor nem suba
// do que descobrir isso só quando alguém tentar fazer login
getJwtSecret();

const port = Number(process.env.PORT ?? 3333);

app.listen(port, () => {
  console.log(`API do Grana rodando em http://localhost:${port}`);
});
