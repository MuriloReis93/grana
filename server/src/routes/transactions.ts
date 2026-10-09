import { Router } from "express";
import { z } from "zod";
import { pool } from "../db.js";
import { MONTH_PATTERN, currentMonth, monthRange } from "../lib/dates.js";
import { HttpError, parseId } from "../lib/errors.js";

export const transactionsRouter = Router();

const transactionSchema = z.object({
  description: z.string().trim().min(1, "Descreva a transação").max(120),
  amountCents: z.number().int().positive("O valor precisa ser maior que zero"),
  type: z.enum(["income", "expense"]),
  categoryId: z.number().int().positive().nullable().default(null),
  occurredOn: z.string().date("Data inválida"), // formato "AAAA-MM-DD"
});

// Filtros da listagem. Tudo chega como texto na URL: ?month=2026-10&type=expense
const listFiltersSchema = z.object({
  month: z.string().regex(MONTH_PATTERN).default(currentMonth),
  type: z.enum(["income", "expense"]).optional(),
  categoryId: z.coerce.number().int().positive().optional(),
});

function toTransaction(row: any) {
  return {
    id: row.id,
    description: row.description,
    amountCents: row.amount_cents,
    type: row.type,
    occurredOn: row.occurred_on,
    category: row.category_id
      ? { id: row.category_id, name: row.category_name, color: row.category_color }
      : null,
  };
}

/**
 * Antes de salvar, confere se a categoria escolhida é mesmo do usuário
 * e se combina com o tipo (não dá pra lançar um "Salário" como despesa).
 */
async function assertCategoryIsValid(
  categoryId: number | null,
  type: string,
  userId: number,
) {
  if (categoryId === null) return;

  const { rows } = await pool.query(
    "SELECT type FROM categories WHERE id = $1 AND user_id = $2",
    [categoryId, userId],
  );

  if (!rows[0]) {
    throw new HttpError(400, "Categoria não encontrada");
  }
  if (rows[0].type !== type) {
    throw new HttpError(400, "A categoria não combina com o tipo da transação");
  }
}

// Busca uma transação já com os dados da categoria (usado depois de criar/editar)
async function findTransaction(id: number, userId: number) {
  const { rows } = await pool.query(
    `SELECT t.*, c.name AS category_name, c.color AS category_color
       FROM transactions t
       LEFT JOIN categories c ON c.id = t.category_id
      WHERE t.id = $1 AND t.user_id = $2`,
    [id, userId],
  );
  return rows[0] ? toTransaction(rows[0]) : null;
}

// GET /api/transactions?month=2026-10
transactionsRouter.get("/", async (req, res) => {
  const filters = listFiltersSchema.parse(req.query);
  const { start, end } = monthRange(filters.month);

  // Monto o WHERE aos poucos porque "type" e "categoryId" são opcionais.
  // Os valores nunca vão colados no SQL, sempre como $1, $2... (isso evita SQL injection).
  const conditions = ["t.user_id = $1", "t.occurred_on >= $2", "t.occurred_on < $3"];
  const params: unknown[] = [req.userId, start, end];

  if (filters.type) {
    params.push(filters.type);
    conditions.push(`t.type = $${params.length}`);
  }
  if (filters.categoryId) {
    params.push(filters.categoryId);
    conditions.push(`t.category_id = $${params.length}`);
  }

  // LEFT JOIN (e não JOIN) para não sumir com as transações sem categoria
  const { rows } = await pool.query(
    `SELECT t.*, c.name AS category_name, c.color AS category_color
       FROM transactions t
       LEFT JOIN categories c ON c.id = t.category_id
      WHERE ${conditions.join(" AND ")}
      ORDER BY t.occurred_on DESC, t.id DESC`,
    params,
  );

  res.json(rows.map(toTransaction));
});

transactionsRouter.post("/", async (req, res) => {
  const data = transactionSchema.parse(req.body);
  const userId = req.userId!;

  await assertCategoryIsValid(data.categoryId, data.type, userId);

  const { rows } = await pool.query(
    `INSERT INTO transactions (user_id, category_id, description, amount_cents, type, occurred_on)
     VALUES ($1, $2, $3, $4, $5, $6)
     RETURNING id`,
    [userId, data.categoryId, data.description, data.amountCents, data.type, data.occurredOn],
  );

  res.status(201).json(await findTransaction(rows[0].id, userId));
});

transactionsRouter.put("/:id", async (req, res) => {
  const id = parseId(req.params.id);
  const data = transactionSchema.parse(req.body);
  const userId = req.userId!;

  await assertCategoryIsValid(data.categoryId, data.type, userId);

  const result = await pool.query(
    `UPDATE transactions
        SET category_id = $1, description = $2, amount_cents = $3, type = $4, occurred_on = $5
      WHERE id = $6 AND user_id = $7`,
    [data.categoryId, data.description, data.amountCents, data.type, data.occurredOn, id, userId],
  );

  if (!result.rowCount) {
    throw new HttpError(404, "Transação não encontrada");
  }

  res.json(await findTransaction(id, userId));
});

transactionsRouter.delete("/:id", async (req, res) => {
  const result = await pool.query("DELETE FROM transactions WHERE id = $1 AND user_id = $2", [
    parseId(req.params.id),
    req.userId,
  ]);

  if (!result.rowCount) {
    throw new HttpError(404, "Transação não encontrada");
  }

  res.status(204).end();
});
