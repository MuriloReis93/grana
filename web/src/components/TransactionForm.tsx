import { useState, type FormEvent } from "react";
import { centsToInput, parseMoneyToCents, todayIso } from "../lib/format";
import type { Category, Transaction, TransactionType } from "../types";

// O que o formulário entrega pra página quando a pessoa clica em salvar
export interface TransactionInput {
  description: string;
  amountCents: number;
  type: TransactionType;
  categoryId: number | null;
  occurredOn: string;
}

interface TransactionFormProps {
  categories: Category[];
  initial?: Transaction | null; // quando vem preenchido, o form está em modo "editar"
  onSubmit: (data: TransactionInput) => Promise<void>;
  onCancel?: () => void;
}

export function TransactionForm({ categories, initial, onSubmit, onCancel }: TransactionFormProps) {
  // Os campos começam com os dados da transação (editando) ou vazios (criando)
  const [type, setType] = useState<TransactionType>(initial?.type ?? "expense");
  const [description, setDescription] = useState(initial?.description ?? "");
  const [amount, setAmount] = useState(initial ? centsToInput(initial.amountCents) : "");
  const [categoryId, setCategoryId] = useState(initial?.category?.id?.toString() ?? "");
  const [occurredOn, setOccurredOn] = useState(initial?.occurredOn ?? todayIso());
  const [error, setError] = useState("");
  const [saving, setSaving] = useState(false);

  // Só aparecem as categorias do tipo escolhido (despesa ou entrada)
  const availableCategories = categories.filter((category) => category.type === type);

  function handleTypeChange(newType: TransactionType) {
    setType(newType);
    setCategoryId(""); // a categoria antiga era do outro tipo, então limpo
  }

  async function handleSubmit(event: FormEvent) {
    event.preventDefault();

    const amountCents = parseMoneyToCents(amount);
    if (amountCents === null) {
      setError("Valor inválido. Use o formato 1.234,56");
      return;
    }

    setError("");
    setSaving(true);
    try {
      await onSubmit({
        description,
        amountCents,
        type,
        categoryId: categoryId ? Number(categoryId) : null,
        occurredOn,
      });

      // Depois de criar, limpo o form pra próxima. (Editando, a página fecha o form.)
      if (!initial) {
        setDescription("");
        setAmount("");
      }
    } catch (err) {
      setError(err instanceof Error ? err.message : "Não foi possível salvar");
    } finally {
      setSaving(false);
    }
  }

  return (
    <form className="card transaction-form" onSubmit={handleSubmit}>
      <div className="type-toggle">
        <button
          type="button"
          className={type === "expense" ? "active expense" : ""}
          onClick={() => handleTypeChange("expense")}
        >
          Saída
        </button>
        <button
          type="button"
          className={type === "income" ? "active income" : ""}
          onClick={() => handleTypeChange("income")}
        >
          Entrada
        </button>
      </div>

      <label>
        Descrição
        <input
          value={description}
          onChange={(e) => setDescription(e.target.value)}
          placeholder={type === "expense" ? "Ex.: Compra do mês" : "Ex.: Salário"}
          required
        />
      </label>

      <div className="form-row">
        <label>
          Valor (R$)
          <input
            value={amount}
            onChange={(e) => setAmount(e.target.value)}
            placeholder="0,00"
            inputMode="decimal" // no celular abre o teclado numérico
            required
          />
        </label>

        <label>
          Data
          <input type="date" value={occurredOn} onChange={(e) => setOccurredOn(e.target.value)} required />
        </label>
      </div>

      <label>
        Categoria
        <select value={categoryId} onChange={(e) => setCategoryId(e.target.value)}>
          <option value="">Sem categoria</option>
          {availableCategories.map((category) => (
            <option key={category.id} value={category.id}>
              {category.name}
            </option>
          ))}
        </select>
      </label>

      {error && <p className="error">{error}</p>}

      <div className="form-actions">
        {onCancel && (
          <button type="button" className="button secondary" onClick={onCancel}>
            Cancelar
          </button>
        )}
        <button className="button" disabled={saving}>
          {saving ? "Salvando..." : initial ? "Salvar alterações" : "Adicionar"}
        </button>
      </div>
    </form>
  );
}
