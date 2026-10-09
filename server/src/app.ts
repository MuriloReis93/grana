import cors from "cors";
import express from "express";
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

// O tratador de erros precisa ser o último middleware registrado
app.use(errorHandler);
