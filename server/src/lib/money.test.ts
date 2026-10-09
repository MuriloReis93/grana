import { describe, expect, it } from "vitest";
import { formatCents, parseMoneyToCents } from "./money.js";

describe("parseMoneyToCents", () => {
  it("entende valores no formato brasileiro", () => {
    expect(parseMoneyToCents("1.234,56")).toBe(123456);
    expect(parseMoneyToCents("99")).toBe(9900);
    expect(parseMoneyToCents("R$ 12,90")).toBe(1290);
  });

  it("trata uma casa decimal como dezenas de centavos", () => {
    // "10,5" é dez reais e CINQUENTA centavos, não cinco
    expect(parseMoneyToCents("10,5")).toBe(1050);
  });

  it("recusa texto que não é dinheiro", () => {
    expect(parseMoneyToCents("abc")).toBeNull();
    expect(parseMoneyToCents("10,555")).toBeNull();
    expect(parseMoneyToCents("1,234.56")).toBeNull(); // formato americano
    expect(parseMoneyToCents("0")).toBeNull();
  });
});

describe("formatCents", () => {
  it("formata centavos como real", () => {
    // O toLocaleString usa um espaço especial (não quebrável) depois do "R$",
    // por isso normalizo antes de comparar
    expect(formatCents(123456).replace(/\s/g, " ")).toBe("R$ 1.234,56");
  });
});
