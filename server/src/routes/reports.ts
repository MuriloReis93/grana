import { Router } from "express";
import { z } from "zod";
import { pool } from "../db.js";
import { MONTH_PATTERN, currentMonth, lastMonths, monthRange } from "../lib/dates.js";

export const reportsRouter = Router();

const summaryQuerySchema = z.object({
  month: z.string().regex(MONTH_PATTERN).default(currentMonth),
});

const historyQuerySchema = z.object({
  month: z.string().regex(MONTH_PATTERN).default(currentMonth),
  months: z.coerce.number().int().min(1).max(12).default(6),
});

/**
 * GET /api/reports/summary?month=2026-10
 * Os números do topo do dashboard: quanto entrou, quanto saiu, o saldo
 * e o gasto de cada categoria comparado com a meta.
 */
reportsRouter.get("/summary", async (req, res) => {
  const { month } = summaryQuerySchema.parse(req.query);
  const { start, end } = monthRange(month);

  // Deixo o banco fazer a soma. Trazer todas as transações pra somar no JavaScript
  // funcionaria, mas fica cada vez mais lento conforme os dados crescem.
  //
  // FILTER (WHERE ...) é um recurso do Postgres: soma só as linhas que passam no filtro.
  // COALESCE troca o NULL por 0 quando o mês não tem nenhuma transação.
  const totals = await pool.query(
    `SELECT
       COALESCE(SUM(amount_cents) FILTER (WHERE type = 'income'), 0)  AS income,
       COALESCE(SUM(amount_cents) FILTER (WHERE type = 'expense'), 0) AS expense
     FROM transactions
     WHERE user_id = $1 AND occurred_on >= $2 AND occurred_on < $3`,
    [req.userId, start, end],
  );

  // Gasto por categoria de despesa. O filtro de data fica dentro do JOIN
  // de propósito: assim a categoria aparece mesmo se não teve gasto no mês (total 0).
  const byCategory = await pool.query(
    `SELECT c.id, c.name, c.color, c.monthly_limit_cents,
            COALESCE(SUM(t.amount_cents), 0) AS total
       FROM categories c
       LEFT JOIN transactions t
              ON t.category_id = c.id
             AND t.occurred_on >= $2 AND t.occurred_on < $3
      WHERE c.user_id = $1 AND c.type = 'expense'
      GROUP BY c.id
      ORDER BY total DESC, c.name`,
    [req.userId, start, end],
  );

  // SUM no Postgres devolve "bigint", que o driver entrega como texto
  // (pra não perder precisão). Por isso o Number() aqui.
  const income = Number(totals.rows[0].income);
  const expense = Number(totals.rows[0].expense);

  res.json({
    month,
    incomeCents: income,
    expenseCents: expense,
    balanceCents: income - expense,
    expensesByCategory: byCategory.rows.map((row) => ({
      id: row.id,
      name: row.name,
      color: row.color,
      totalCents: Number(row.total),
      monthlyLimitCents: row.monthly_limit_cents,
    })),
  });
});

/**
 * GET /api/reports/history?month=2026-10&months=6
 * Entradas e saídas dos últimos meses, pro gráfico de barras.
 */
reportsRouter.get("/history", async (req, res) => {
  const { month, months } = historyQuerySchema.parse(req.query);

  const monthList = lastMonths(month, months);
  const start = monthRange(monthList[0]).start;
  const end = monthRange(month).end;

  // to_char agrupa as datas por "AAAA-MM"
  const { rows } = await pool.query(
    `SELECT to_char(occurred_on, 'YYYY-MM') AS month,
            COALESCE(SUM(amount_cents) FILTER (WHERE type = 'income'), 0)  AS income,
            COALESCE(SUM(amount_cents) FILTER (WHERE type = 'expense'), 0) AS expense
       FROM transactions
      WHERE user_id = $1 AND occurred_on >= $2 AND occurred_on < $3
      GROUP BY 1`,
    [req.userId, start, end],
  );

  // O banco só devolve os meses que tiveram movimento.
  // Aqui eu completo os que faltam com zero, pra o gráfico não ficar com buracos.
  const totalsByMonth = new Map(rows.map((row) => [row.month, row]));

  res.json(
    monthList.map((m) => ({
      month: m,
      incomeCents: Number(totalsByMonth.get(m)?.income ?? 0),
      expenseCents: Number(totalsByMonth.get(m)?.expense ?? 0),
    })),
  );
});
