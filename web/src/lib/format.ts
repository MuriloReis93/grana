// Formatação de dinheiro e datas para exibir na tela.
// Lembrando: a API sempre trabalha com centavos (número inteiro).

const brl = new Intl.NumberFormat("pt-BR", { style: "currency", currency: "BRL" });

/** 123456 -> "R$ 1.234,56" */
export function formatCents(cents: number): string {
  return brl.format(cents / 100);
}

/**
 * O contrário: pega o que a pessoa digitou e devolve centavos.
 * "1.234,56" -> 123456 | "10,5" -> 1050 | "abc" -> null
 */
export function parseMoneyToCents(input: string): number | null {
  const cleaned = input.replace(/R\$|\s/g, "");
  if (!/^\d{1,3}(\.\d{3})*(,\d{1,2})?$|^\d+(,\d{1,2})?$/.test(cleaned)) {
    return null;
  }

  const [reais, centavos = "0"] = cleaned.replace(/\./g, "").split(",");
  const cents = Number(reais) * 100 + Number(centavos.padEnd(2, "0"));
  return cents > 0 ? cents : null;
}

/** 123456 -> "1234,56" (pra preencher o campo quando a pessoa vai editar) */
export function centsToInput(cents: number): string {
  return (cents / 100).toFixed(2).replace(".", ",");
}

/** "2026-10-08" -> "08/10/2026" */
export function formatDate(isoDate: string): string {
  const [year, month, day] = isoDate.split("-");
  return `${day}/${month}/${year}`;
}

/** "2026-10" -> "outubro de 2026" */
export function formatMonth(month: string): string {
  const [year, monthNumber] = month.split("-").map(Number);
  return new Date(year, monthNumber - 1, 1).toLocaleDateString("pt-BR", {
    month: "long",
    year: "numeric",
  });
}

/** "2026-10" -> "out" (rótulo curto pro gráfico) */
export function formatShortMonth(month: string): string {
  const [year, monthNumber] = month.split("-").map(Number);
  return new Date(year, monthNumber - 1, 1)
    .toLocaleDateString("pt-BR", { month: "short" })
    .replace(".", "");
}

/** Soma (ou subtrai) meses: shiftMonth("2026-01", -1) -> "2025-12" */
export function shiftMonth(month: string, amount: number): string {
  const [year, monthNumber] = month.split("-").map(Number);
  const date = new Date(year, monthNumber - 1 + amount, 1);
  return `${date.getFullYear()}-${String(date.getMonth() + 1).padStart(2, "0")}`;
}

export function currentMonth(): string {
  return todayIso().slice(0, 7); // "2026-10-08" -> "2026-10"
}

/** Data de hoje em "AAAA-MM-DD", no fuso do usuário (toISOString usaria UTC) */
export function todayIso(): string {
  const now = new Date();
  const month = String(now.getMonth() + 1).padStart(2, "0");
  const day = String(now.getDate()).padStart(2, "0");
  return `${now.getFullYear()}-${month}-${day}`;
}
