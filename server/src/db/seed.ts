// Cria um usuário de demonstração com 6 meses de transações,
// pra dar pra ver o dashboard funcionando sem cadastrar tudo na mão.
//
// Rodar com: npm run db:seed
// Login: demo@grana.dev / demo12345

import bcrypt from "bcryptjs";
import { pool } from "../db.js";
import { currentMonth, lastMonths } from "../lib/dates.js";

const DEMO_EMAIL = "demo@grana.dev";
const DEMO_PASSWORD = "demo12345";

// [nome, tipo, cor, meta mensal em centavos]
const categories = [
  ["Salário", "income", "#16a34a", null],
  ["Freela", "income", "#0d9488", null],
  ["Mercado", "expense", "#ea580c", 90000],
  ["Transporte", "expense", "#2563eb", 30000],
  ["Lazer", "expense", "#9333ea", 25000],
  ["Contas da casa", "expense", "#dc2626", 60000],
] as const;

// Lançamentos que se repetem todo mês: [descrição, categoria, dia, valor base em centavos]
const monthlyEntries = [
  ["Salário", "Salário", 5, 320000],
  ["Aluguel + condomínio", "Contas da casa", 10, 45000],
  ["Conta de luz", "Contas da casa", 12, 9000],
  ["Mercado do mês", "Mercado", 6, 52000],
  ["Feira", "Mercado", 20, 14000],
  ["Recarga do cartão de ônibus", "Transporte", 3, 18000],
  ["Uber", "Transporte", 17, 6000],
  ["Cinema", "Lazer", 14, 6000],
  ["Lanche com a galera", "Lazer", 23, 9000],
] as const;

// Varia o valor em até ±20% pra cada mês não ficar idêntico ao outro
function vary(cents: number): number {
  return Math.round(cents * (0.8 + Math.random() * 0.4));
}

const client = await pool.connect();

try {
  await client.query("BEGIN");

  // Apaga o demo anterior (o CASCADE do banco leva junto as categorias e transações)
  await client.query("DELETE FROM users WHERE email = $1", [DEMO_EMAIL]);

  const passwordHash = await bcrypt.hash(DEMO_PASSWORD, 10);
  const { rows } = await client.query(
    "INSERT INTO users (name, email, password_hash) VALUES ($1, $2, $3) RETURNING id",
    ["Conta Demo", DEMO_EMAIL, passwordHash],
  );
  const userId = rows[0].id;

  // Guarda nome da categoria -> id, pra usar nos lançamentos
  const categoryIds = new Map<string, number>();
  for (const [name, type, color, limit] of categories) {
    const result = await client.query(
      `INSERT INTO categories (user_id, name, type, color, monthly_limit_cents)
       VALUES ($1, $2, $3, $4, $5) RETURNING id`,
      [userId, name, type, color, limit],
    );
    categoryIds.set(name, result.rows[0].id);
  }

  const today = new Date().getDate();
  const thisMonth = currentMonth();

  for (const month of lastMonths(thisMonth, 6)) {
    for (const [description, categoryName, day, baseCents] of monthlyEntries) {
      // No mês atual, só cria o que já "aconteceu" até hoje
      if (month === thisMonth && day > today) continue;

      const type = categoryName === "Salário" ? "income" : "expense";
      await client.query(
        `INSERT INTO transactions (user_id, category_id, description, amount_cents, type, occurred_on)
         VALUES ($1, $2, $3, $4, $5, $6)`,
        [
          userId,
          categoryIds.get(categoryName),
          description,
          type === "income" ? baseCents : vary(baseCents),
          type,
          `${month}-${String(day).padStart(2, "0")}`,
        ],
      );
    }

    // Um freela de vez em quando (mais ou menos metade dos meses)
    if (Math.random() > 0.5 && month !== thisMonth) {
      await client.query(
        `INSERT INTO transactions (user_id, category_id, description, amount_cents, type, occurred_on)
         VALUES ($1, $2, 'Site para cliente', $3, 'income', $4)`,
        [userId, categoryIds.get("Freela"), vary(80000), `${month}-25`],
      );
    }
  }

  await client.query("COMMIT");
  console.log(`Pronto! Entre com ${DEMO_EMAIL} / ${DEMO_PASSWORD}`);
} catch (error) {
  await client.query("ROLLBACK");
  console.error("Falhou ao criar os dados de exemplo:", error);
  process.exitCode = 1;
} finally {
  client.release();
  await pool.end();
}
