import { useEffect, useState } from "react";
import { api } from "../api";
import { MonthPicker } from "../components/MonthPicker";
import { TransactionForm, type TransactionInput } from "../components/TransactionForm";
import { useMonthParam } from "../hooks/useMonthParam";
import { formatCents, formatDate } from "../lib/format";
import type { Category, Transaction } from "../types";

export function TransactionsPage() {
  const [month, setMonth] = useMonthParam();
  const [transactions, setTransactions] = useState<Transaction[]>([]);
  const [categories, setCategories] = useState<Category[]>([]);
  const [editing, setEditing] = useState<Transaction | null>(null);
  const [error, setError] = useState("");

  // As categorias não mudam com o mês, então busco só uma vez
  useEffect(() => {
    api<Category[]>("/categories").then(setCategories).catch((err) => setError(err.message));
  }, []);

  useEffect(() => {
    let ignore = false;
    api<Transaction[]>(`/transactions?month=${month}`)
      .then((data) => !ignore && setTransactions(data))
      .catch((err) => !ignore && setError(err.message));

    return () => {
      ignore = true;
    };
  }, [month]);

  async function handleCreate(data: TransactionInput) {
    const created = await api<Transaction>("/transactions", { method: "POST", body: data });

    // Só coloco na lista se a data cair no mês que está aberto na tela
    if (created.occurredOn.startsWith(month)) {
      // Junta e reordena pela data, do mais recente pro mais antigo
      setTransactions((current) =>
        [created, ...current].sort((a, b) => b.occurredOn.localeCompare(a.occurredOn)),
      );
    }
  }

  async function handleUpdate(data: TransactionInput) {
    if (!editing) return;
    const updated = await api<Transaction>(`/transactions/${editing.id}`, { method: "PUT", body: data });

    setTransactions((current) =>
      current
        .map((item) => (item.id === updated.id ? updated : item))
        // Se a data mudou pra outro mês, ela sai da lista atual
        .filter((item) => item.occurredOn.startsWith(month))
        .sort((a, b) => b.occurredOn.localeCompare(a.occurredOn)),
    );
    setEditing(null);
  }

  async function handleDelete(transaction: Transaction) {
    if (!window.confirm(`Apagar "${transaction.description}"?`)) return;

    try {
      await api(`/transactions/${transaction.id}`, { method: "DELETE" });
      setTransactions((current) => current.filter((item) => item.id !== transaction.id));
    } catch (err) {
      setError(err instanceof Error ? err.message : "Não foi possível apagar");
    }
  }

  return (
    <>
      <div className="page-header">
        <h1>Transações</h1>
        <MonthPicker month={month} onChange={setMonth} />
      </div>

      {error && <p className="error">{error}</p>}

      <div className="transactions-layout">
        {/* A "key" faz o React recriar o form quando troco qual transação estou editando.
            Sem ela, os campos continuariam com os valores da anterior. */}
        <TransactionForm
          key={editing?.id ?? "new"}
          categories={categories}
          initial={editing}
          onSubmit={editing ? handleUpdate : handleCreate}
          onCancel={editing ? () => setEditing(null) : undefined}
        />

        <section className="card">
          {transactions.length === 0 ? (
            <p className="muted">Nenhuma transação neste mês ainda.</p>
          ) : (
            <ul className="transaction-list">
              {transactions.map((transaction) => (
                <li key={transaction.id} className={editing?.id === transaction.id ? "editing" : ""}>
                  <div>
                    <strong>{transaction.description}</strong>
                    <span className="muted">
                      {formatDate(transaction.occurredOn)}
                      {transaction.category && (
                        <>
                          {" · "}
                          <span className="dot" style={{ background: transaction.category.color }} />
                          {transaction.category.name}
                        </>
                      )}
                    </span>
                  </div>

                  <div className="transaction-actions">
                    <strong className={transaction.type}>
                      {transaction.type === "expense" ? "− " : "+ "}
                      {formatCents(transaction.amountCents)}
                    </strong>
                    <button className="button-link" onClick={() => setEditing(transaction)}>
                      Editar
                    </button>
                    <button className="button-link danger" onClick={() => handleDelete(transaction)}>
                      Apagar
                    </button>
                  </div>
                </li>
              ))}
            </ul>
          )}
        </section>
      </div>
    </>
  );
}
