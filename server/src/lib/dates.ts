// Ajudantes para trabalhar com meses no formato "AAAA-MM" (ex.: "2026-10").
// É esse formato que o front manda quando a pessoa escolhe um mês na tela.

export const MONTH_PATTERN = /^\d{4}-(0[1-9]|1[0-2])$/;

/**
 * Recebe "2026-10" e devolve o intervalo de datas daquele mês:
 * { start: "2026-10-01", end: "2026-11-01" }
 *
 * O "end" é o primeiro dia do mês SEGUINTE, e a consulta usa "< end".
 * Assim não preciso saber se o mês tem 28, 30 ou 31 dias.
 */
export function monthRange(month: string): { start: string; end: string } {
  const [year, monthNumber] = month.split("-").map(Number);

  const nextYear = monthNumber === 12 ? year + 1 : year;
  const nextMonth = monthNumber === 12 ? 1 : monthNumber + 1;

  return {
    start: `${month}-01`,
    end: `${nextYear}-${String(nextMonth).padStart(2, "0")}-01`,
  };
}

/** Mês atual no formato "AAAA-MM" */
export function currentMonth(): string {
  const now = new Date();
  return `${now.getFullYear()}-${String(now.getMonth() + 1).padStart(2, "0")}`;
}

/**
 * Lista os últimos N meses terminando em `lastMonth`, do mais antigo pro mais novo.
 * lastMonths("2026-02", 3) -> ["2025-12", "2026-01", "2026-02"]
 */
export function lastMonths(lastMonth: string, count: number): string[] {
  const [year, monthNumber] = lastMonth.split("-").map(Number);
  const months: string[] = [];

  for (let i = count - 1; i >= 0; i--) {
    // O Date "conserta" sozinho mês negativo: mês -1 de 2026 vira dezembro de 2025
    const date = new Date(year, monthNumber - 1 - i, 1);
    months.push(`${date.getFullYear()}-${String(date.getMonth() + 1).padStart(2, "0")}`);
  }

  return months;
}
