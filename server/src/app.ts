import cors from "cors";
import express from "express";
import { existsSync } from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";
import { errorHandler } from "./lib/errors.js";
import { requireAuth } from "./middleware/auth.js";
import { authRouter } from "./routes/auth.js";
import { categoriesRouter } from "./routes/categories.js";
import { reportsRouter } from "./routes/reports.js";
import { transactionsRouter } from "./routes/transactions.js";

// Separei a criação do app do "listen" (que fica no index.ts).
// Assim dá pra importar o app em testes sem subir um servidor de verdade.
export const app = express();

app.use(cors({ origin: process.env.WEB_ORIGIN ?? "http://localhost:5173" }));
app.use(express.json()); // transforma o corpo JSON das requisições em objeto (req.body)

// Rota simples pra checar se a API está no ar
app.get("/api/health", (_req, res) => {
  res.json({ status: "ok" });
});

// Login e cadastro são públicos...
app.use("/api/auth", authRouter);

// ...daqui pra baixo, tudo exige estar logado
app.use("/api/categories", requireAuth, categoriesRouter);
app.use("/api/transactions", requireAuth, transactionsRouter);
app.use("/api/reports", requireAuth, reportsRouter);

// Rota de API que não existe: responde em JSON, e não com a página do site
app.use("/api", (_req, res) => {
  res.status(404).json({ error: "Rota não encontrada" });
});

// ---------- Site (front-end) ----------
// No ar, a API também entrega o site já compilado (pasta web/dist).
// Assim fica tudo num endereço só e o front chama "/api/..." sem problema de CORS.
// No desenvolvimento essa pasta normalmente não existe, e quem serve o site é o Vite.
const webDist = fileURLToPath(new URL("../../web/dist", import.meta.url));

if (existsSync(webDist)) {
  app.use(express.static(webDist));

  // Quem cuida das rotas do site (/transacoes, /categorias...) é o React Router, no navegador.
  // Então, pra qualquer outro GET, devolvo o index.html e deixo o React decidir a tela.
  app.use((req, res, next) => {
    if (req.method !== "GET") return next();
    res.sendFile(path.join(webDist, "index.html"));
  });
}

// O tratador de erros precisa ser o último middleware registrado
app.use(errorHandler);
