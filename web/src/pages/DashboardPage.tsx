import { useEffect, useState } from "react";
import { Link } from "react-router-dom";
import { Bar, BarChart, CartesianGrid, Legend, ResponsiveContainer, Tooltip, XAxis, YAxis } from "recharts";
import { api } from "../api";
import { MonthPicker } from "../components/MonthPicker";
import { useMonthParam } from "../hooks/useMonthParam";
import { formatCents, formatShortMonth } from "../lib/format";
import type { MonthHistory, MonthSummary } from "../types";

export function DashboardPage() {
  const [month, setMonth] = useMonthParam();
  const [summary, setSummary] = useState<MonthSummary | null>(null);
  const [history, setHistory] = useState<MonthHistory[]>([]);
  const [error, setError] = useState("");

  // Toda vez que o mês muda, busco o resumo e o histórico de novo
  useEffect(() => {
    // Se a pessoa clicar rápido nas setas, uma resposta antiga pode chegar depois
    // da nova e sobrescrever a tela. Essa flag ignora respostas de meses que já não importam.
    let ignore = false;
    setError("");

    Promise.all([
      api<MonthSummary>(`/reports/summary?month=${month}`),
      api<MonthHistory[]>(`/reports/history?month=${month}&months=6`),
    ])
      .then(([summaryData, historyData]) => {
        if (ignore) return;
        setSummary(summaryData);
        setHistory(historyData);
      })
      .catch((err) => !ignore && setError(err.message));

    return () => {
      ignore = true;
    };
  }, [month]);

  // O gráfico trabalha melhor com reais (número decimal) do que com centavos
  const chartData = history.map((item) => ({
    name: formatShortMonth(item.month),
    Entradas: item.incomeCents / 100,
    Saídas: item.expenseCents / 100,
  }));

  return (
    <>
      <div className="page-header">
        <h1>Resumo</h1>
        <MonthPicker month={month} onChange={setMonth} />
      </div>

      {error && <p className="error">{error}</p>}

      {summary && (
        <>
          <section className="summary-cards">
            <div className="card">
              <span className="muted">Entradas</span>
              <strong className="income">{formatCents(summary.incomeCents)}</strong>
            </div>
            <div className="card">
              <span className="muted">Saídas</span>
              <strong className="expense">{formatCents(summary.expenseCents)}</strong>
            </div>
            <div className="card">
              <span className="muted">Saldo do mês</span>
              <strong className={summary.balanceCents >= 0 ? "income" : "expense"}>
                {formatCents(summary.balanceCents)}
              </strong>
            </div>
          </section>

          <div className="dashboard-grid">
            <section className="card">
              <h2>Últimos 6 meses</h2>
              <div className="chart">
                <ResponsiveContainer width="100%" height="100%">
                  <BarChart data={chartData}>
                    <CartesianGrid strokeDasharray="3 3" vertical={false} />
                    <XAxis dataKey="name" />
                    <YAxis width={70} tickFormatter={(value) => `R$ ${value}`} />
                    <Tooltip formatter={(value: number) => formatCents(Math.round(value * 100))} />
                    <Legend />
                    <Bar dataKey="Entradas" fill="#16a34a" radius={[4, 4, 0, 0]} isAnimationActive={false} />
                    <Bar dataKey="Saídas" fill="#dc2626" radius={[4, 4, 0, 0]} isAnimationActive={false} />
                  </BarChart>
                </ResponsiveContainer>
              </div>
            </section>

            <section className="card">
              <h2>Gastos por categoria</h2>
              <CategorySpending items={summary.expensesByCategory} />
            </section>
          </div>
        </>
      )}
    </>
  );
}

/** Lista de categorias com barra de progresso em relação à meta do mês */
function CategorySpending({ items }: { items: MonthSummary["expensesByCategory"] }) {
  // Só mostro categorias que tiveram gasto ou que têm meta definida
  const visible = items.filter((item) => item.totalCents > 0 || item.monthlyLimitCents);

  if (visible.length === 0) {
    return (
      <p className="muted">
        Nenhum gasto neste mês. <Link to="/transacoes">Lançar uma transação</Link>
      </p>
    );
  }

  return (
    <ul className="category-spending">
      {visible.map((item) => {
        const limit = item.monthlyLimitCents;
        // Percentual da meta já usado. Travo em 100% só no desenho da barra.
        const percent = limit ? Math.round((item.totalCents / limit) * 100) : null;
        const overLimit = percent !== null && percent > 100;

        return (
          <li key={item.id}>
            <div className="category-spending-row">
              <span>
                <span className="dot" style={{ background: item.color }} />
                {item.name}
              </span>
              <span className={overLimit ? "expense" : undefined}>
                {formatCents(item.totalCents)}
                {limit && <span className="muted"> / {formatCents(limit)}</span>}
              </span>
            </div>

            {percent !== null && (
              <div className="progress" title={`${percent}% da meta`}>
                <div
                  className={overLimit ? "progress-bar over" : "progress-bar"}
                  style={{ width: `${Math.min(percent, 100)}%`, background: overLimit ? undefined : item.color }}
                />
              </div>
            )}
          </li>
        );
      })}
    </ul>
  );
}
