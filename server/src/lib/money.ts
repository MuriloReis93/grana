// Funções pequenas para lidar com dinheiro.
// Regra do projeto: dentro do sistema, todo valor é um número inteiro de centavos.

/**
 * Converte o que o usuário digitou ("1.234,56", "10,5", "99") em centavos.
 * Retorna null quando o texto não é um valor válido.
 */
export function parseMoneyToCents(input: string): number | null {
  // Tira espaços e o "R$" caso a pessoa tenha colado o valor de algum lugar
  const cleaned = input.replace(/R\$|\s/g, "");

  // Formato brasileiro: ponto separa milhar e vírgula separa centavos.
  // Aceita "1234", "1.234", "1234,5" e "1.234,56".
  const brazilianFormat = /^\d{1,3}(\.\d{3})*(,\d{1,2})?$|^\d+(,\d{1,2})?$/;
  if (!brazilianFormat.test(cleaned)) {
    return null;
  }

  const [reais, centavos = "0"] = cleaned.replace(/\./g, "").split(",");

  // padEnd resolve o caso "10,5": o "5" vira "50" centavos, não 5
  const cents = Number(reais) * 100 + Number(centavos.padEnd(2, "0"));

  return cents > 0 ? cents : null;
}

/** Transforma centavos em texto no formato de real: 123456 -> "R$ 1.234,56" */
export function formatCents(cents: number): string {
  return (cents / 100).toLocaleString("pt-BR", {
    style: "currency",
    currency: "BRL",
  });
}
