import { useEffect, useState, type FormEvent } from "react";
import { api } from "../api";
import { centsToInput, formatCents, parseMoneyToCents } from "../lib/format";
import type { Category, TransactionType } from "../types";

export function CategoriesPage() {
  const [categories, setCategories] = useState<Category[]>([]);
  const [error, setError] = useState("");

  // Campos do formulário de nova categoria
  const [name, setName] = useState("");
  const [type, setType] = useState<TransactionType>("expense");
  const [color, setColor] = useState("#2563eb");

  useEffect(() => {
    api<Category[]>("/categories").then(setCategories).catch((err) => setError(err.message));
  }, []);

  async function handleCreate(event: FormEvent) {
    event.preventDefault();
    setError("");

    try {
      const created = await api<Category>("/categories", {
        method: "POST",
        body: { name, type, color, monthlyLimitCents: null },
      });
      setCategories((current) => [...current, created]);
      setName("");
    } catch (err) {
      setError(err instanceof Error ? err.message : "Não foi possível criar");
    }
  }

  // Pergunta a meta num prompt simples. Deixar o campo vazio remove a meta.
  async function handleEditLimit(category: Category) {
    const currentValue = category.monthlyLimitCents ? centsToInput(category.monthlyLimitCents) : "";
    const answer = window.prompt(`Meta mensal para "${category.name}" (vazio = sem meta):`, currentValue);
    if (answer === null) return; // clicou em cancelar

    const monthlyLimitCents = answer.trim() === "" ? null : parseMoneyToCents(answer);
    if (answer.trim() !== "" && monthlyLimitCents === null) {
      setError("Valor de meta inválido");
      return;
    }

    try {
      const updated = await api<Category>(`/categories/${category.id}`, {
        method: "PUT",
        body: { ...category, monthlyLimitCents },
      });
      setCategories((current) => current.map((item) => (item.id === updated.id ? updated : item)));
    } catch (err) {
      setError(err instanceof Error ? err.message : "Não foi possível salvar a meta");
    }
  }

  async function handleDelete(category: Category) {
    const message = `Apagar a categoria "${category.name}"? As transações dela continuam, só ficam sem categoria.`;
    if (!window.confirm(message)) return;

    try {
      await api(`/categories/${category.id}`, { method: "DELETE" });
      setCategories((current) => current.filter((item) => item.id !== category.id));
    } catch (err) {
      setError(err instanceof Error ? err.message : "Não foi possível apagar");
    }
  }

  const expenseCategories = categories.filter((category) => category.type === "expense");
  const incomeCategories = categories.filter((category) => category.type === "income");

  return (
    <>
      <div className="page-header">
        <h1>Categorias</h1>
      </div>

      {error && <p className="error">{error}</p>}

      <form className="card category-form" onSubmit={handleCreate}>
        <input
          value={name}
          onChange={(e) => setName(e.target.value)}
          placeholder="Nova categoria"
          required
        />
        <select value={type} onChange={(e) => setType(e.target.value as TransactionType)}>
          <option value="expense">Saída</option>
          <option value="income">Entrada</option>
        </select>
        <input type="color" value={color} onChange={(e) => setColor(e.target.value)} aria-label="Cor" />
        <button className="button">Criar</button>
      </form>

      <div className="categories-columns">
        <CategoryList
          title="Saídas"
          categories={expenseCategories}
          onEditLimit={handleEditLimit}
          onDelete={handleDelete}
        />
        <CategoryList title="Entradas" categories={incomeCategories} onDelete={handleDelete} />
      </div>
    </>
  );
}

interface CategoryListProps {
  title: string;
  categories: Category[];
  onEditLimit?: (category: Category) => void; // só despesas têm meta
  onDelete: (category: Category) => void;
}

function CategoryList({ title, categories, onEditLimit, onDelete }: CategoryListProps) {
  return (
    <section className="card">
      <h2>{title}</h2>
      {categories.length === 0 && <p className="muted">Nenhuma categoria.</p>}

      <ul className="category-list">
        {categories.map((category) => (
          <li key={category.id}>
            <span>
              <span className="dot" style={{ background: category.color }} />
              {category.name}
            </span>

            <span className="category-actions">
              {onEditLimit && (
                <button className="button-link" onClick={() => onEditLimit(category)}>
                  {category.monthlyLimitCents
                    ? `Meta: ${formatCents(category.monthlyLimitCents)}`
                    : "Definir meta"}
                </button>
              )}
              <button className="button-link danger" onClick={() => onDelete(category)}>
                Apagar
              </button>
            </span>
          </li>
        ))}
      </ul>
    </section>
  );
}
