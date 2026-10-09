import { describe, expect, it } from "vitest";
import { lastMonths, monthRange } from "./dates.js";

describe("monthRange", () => {
  it("vai do dia 1 até o dia 1 do mês seguinte", () => {
    expect(monthRange("2026-10")).toEqual({ start: "2026-10-01", end: "2026-11-01" });
  });

  it("vira o ano em dezembro", () => {
    expect(monthRange("2026-12")).toEqual({ start: "2026-12-01", end: "2027-01-01" });
  });
});

describe("lastMonths", () => {
  it("volta meses atravessando a virada de ano", () => {
    expect(lastMonths("2026-02", 3)).toEqual(["2025-12", "2026-01", "2026-02"]);
  });
});
