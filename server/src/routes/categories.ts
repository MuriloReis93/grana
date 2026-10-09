import { Router } from "express";
import { z } from "zod";
import { pool } from "../db.js";
import { HttpError, parseId } from "../lib/errors.js";

export const categoriesRouter = Router();

const categorySchema = z.object({
  name: z.string().trim().min(1, "Dê um nome para a categoria").max(40),
  type: z.enum(["income", "expense"]),
  color: z.string().regex(/^#[0-9a-fA-F]{6}$/, "Cor inválida").default("#64748b"),
  // null = sem meta. Só faz sentido em despesa, mas não travo isso aqui.
  monthlyLimitCents: z.number().int().positive().nullable().default(null),
});

// Converte a linha do banco (snake_case) pro formato que o front usa (camelCase)
function toCategory(row: any) {
  return {
    id: row.id,
    name: row.name,
    type: row.type,
    color: row.color,
    monthlyLimitCents: row.monthly_limit_cents,
  };
}

// O Postgres devolve o código 23505 quando um UNIQUE é violado
function isDuplicateError(error: unknown): boolean {
  return (error as { code?: string }).code === "23505";
}

categoriesRouter.get("/", async (req, res) => {
  const { rows } = await pool.query(
    "SELECT * FROM categories WHERE user_id = $1 ORDER BY type, name",
    [req.userId],
  );
  res.json(rows.map(toCategory));
});

categoriesRouter.post("/", async (req, res) => {
  const data = categorySchema.parse(req.body);

  try {
    const { rows } = await pool.query(
      `INSERT INTO categories (user_id, name, type, color, monthly_limit_cents)
       VALUES ($1, $2, $3, $4, $5)
       RETURNING *`,
      [req.userId, data.name, data.type, data.color, data.monthlyLimitCents],
    );
    res.status(201).json(toCategory(rows[0]));
  } catch (error) {
    if (isDuplicateError(error)) {
      throw new HttpError(409, "Você já tem uma categoria com esse nome");
    }
    throw error;
  }
});

categoriesRouter.put("/:id", async (req, res) => {
  const data = categorySchema.parse(req.body);

  try {
    // O "AND user_id = $6" é o que impede alguém de editar a categoria de outra pessoa
    // só trocando o número na URL
    const { rows } = await pool.query(
      `UPDATE categories
          SET name = $1, type = $2, color = $3, monthly_limit_cents = $4
        WHERE id = $5 AND user_id = $6
        RETURNING *`,
      [data.name, data.type, data.color, data.monthlyLimitCents, parseId(req.params.id), req.userId],
    );

    if (!rows[0]) {
      throw new HttpError(404, "Categoria não encontrada");
    }
    res.json(toCategory(rows[0]));
  } catch (error) {
    if (isDuplicateError(error)) {
      throw new HttpError(409, "Você já tem uma categoria com esse nome");
    }
    throw error;
  }
});

categoriesRouter.delete("/:id", async (req, res) => {
  const result = await pool.query("DELETE FROM categories WHERE id = $1 AND user_id = $2", [
    parseId(req.params.id),
    req.userId,
  ]);

  if (!result.rowCount) {
    throw new HttpError(404, "Categoria não encontrada");
  }

  // 204 = deu certo, mas não tenho nada pra devolver
  res.status(204).end();
});
