// Formatos dos dados que vêm da API.
// Ficam num arquivo só para o front inteiro "falar a mesma língua" do back.

export type TransactionType = "income" | "expense";

export interface User {
  id: number;
  name: string;
  email: string;
}

export interface Category {
  id: number;
  name: string;
  type: TransactionType;
  color: string;
  monthlyLimitCents: number | null;
}

export interface Transaction {
  id: number;
  description: string;
  amountCents: number;
  type: TransactionType;
  occurredOn: string; // "AAAA-MM-DD"
  category: Pick<Category, "id" | "name" | "color"> | null;
}

export interface MonthSummary {
  month: string;
  incomeCents: number;
  expenseCents: number;
  balanceCents: number;
  expensesByCategory: {
    id: number;
    name: string;
    color: string;
    totalCents: number;
    monthlyLimitCents: number | null;
  }[];
}

export interface MonthHistory {
  month: string;
  incomeCents: number;
  expenseCents: number;
}
