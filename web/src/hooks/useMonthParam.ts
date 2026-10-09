import { useSearchParams } from "react-router-dom";
import { currentMonth } from "../lib/format";

/**
 * Guarda o mês escolhido na URL (?mes=2026-10) em vez de num useState.
 * Vantagem: dá F5 e o mês continua o mesmo, e o link pode ser compartilhado.
 */
export function useMonthParam(): [string, (month: string) => void] {
  const [searchParams, setSearchParams] = useSearchParams();

  const fromUrl = searchParams.get("mes");
  const month = fromUrl && /^\d{4}-\d{2}$/.test(fromUrl) ? fromUrl : currentMonth();

  function setMonth(newMonth: string) {
    setSearchParams({ mes: newMonth });
  }

  return [month, setMonth];
}
