import bcrypt from "bcryptjs";
import { Router } from "express";
import { z } from "zod";
import { pool } from "../db.js";
import { HttpError } from "../lib/errors.js";
import { createToken, requireAuth } from "../middleware/auth.js";

export const authRouter = Router();

const registerSchema = z.object({
  name: z.string().trim().min(2, "Nome muito curto"),
  email: z.string().trim().toLowerCase().email("E-mail inválido"),
  password: z.string().min(8, "A senha precisa ter pelo menos 8 caracteres"),
});

const loginSchema = z.object({
  email: z.string().trim().toLowerCase().email("E-mail inválido"),
  password: z.string().min(1, "Digite a senha"),
});

// Categorias que todo usuário novo já ganha, pra não começar com a tela vazia
const DEFAULT_CATEGORIES = [
  { name: "Salário", type: "income", color: "#16a34a" },
  { name: "Freela", type: "income", color: "#0d9488" },
  { name: "Mercado", type: "expense", color: "#ea580c" },
  { name: "Transporte", type: "expense", color: "#2563eb" },
  { name: "Lazer", type: "expense", color: "#9333ea" },
  { name: "Contas da casa", type: "expense", color: "#dc2626" },
];

// POST /api/auth/register: cria a conta e já devolve o token (a pessoa entra direto)
authRouter.post("/register", async (req, res) => {
  const { name, email, password } = registerSchema.parse(req.body);

  const existing = await pool.query("SELECT id FROM users WHERE email = $1", [email]);
  if (existing.rowCount) {
    throw new HttpError(409, "Já existe uma conta com esse e-mail");
  }

  // O 10 é o "custo" do bcrypt: quanto maior, mais lento pra gerar (e pra um atacante testar senhas)
  const passwordHash = await bcrypt.hash(password, 10);

  // Usuário e categorias padrão entram juntos numa transação:
  // se uma parte falhar, nada é salvo e o banco não fica pela metade.
  const client = await pool.connect();
  try {
    await client.query("BEGIN");

    const { rows } = await client.query(
      `INSERT INTO users (name, email, password_hash)
       VALUES ($1, $2, $3)
       RETURNING id, name, email`,
      [name, email, passwordHash],
    );
    const user = rows[0];

    for (const category of DEFAULT_CATEGORIES) {
      await client.query(
        "INSERT INTO categories (user_id, name, type, color) VALUES ($1, $2, $3, $4)",
        [user.id, category.name, category.type, category.color],
      );
    }

    await client.query("COMMIT");
    res.status(201).json({ token: createToken(user.id), user });
  } catch (error) {
    await client.query("ROLLBACK");
    throw error;
  } finally {
    // Devolve a conexão pro pool. Esquecer isso trava a API depois de algumas requisições.
    client.release();
  }
});

// POST /api/auth/login
authRouter.post("/login", async (req, res) => {
  const { email, password } = loginSchema.parse(req.body);

  const { rows } = await pool.query(
    "SELECT id, name, email, password_hash FROM users WHERE email = $1",
    [email],
  );
  const user = rows[0];

  // A mesma mensagem para "e-mail não existe" e "senha errada".
  // Assim ninguém descobre quais e-mails têm conta só testando o login.
  const passwordMatches = user && (await bcrypt.compare(password, user.password_hash));
  if (!passwordMatches) {
    throw new HttpError(401, "E-mail ou senha incorretos");
  }

  res.json({
    token: createToken(user.id),
    user: { id: user.id, name: user.name, email: user.email },
  });
});

// GET /api/auth/me: o front chama ao abrir a página pra saber se o token guardado ainda vale
authRouter.get("/me", requireAuth, async (req, res) => {
  const { rows } = await pool.query("SELECT id, name, email FROM users WHERE id = $1", [
    req.userId,
  ]);

  if (!rows[0]) {
    throw new HttpError(401, "Usuário não encontrado");
  }

  res.json({ user: rows[0] });
});
