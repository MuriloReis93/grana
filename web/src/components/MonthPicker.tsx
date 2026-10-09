import { formatMonth, shiftMonth } from "../lib/format";

interface MonthPickerProps {
  month: string; // "AAAA-MM"
  onChange: (month: string) => void;
}

/** Setinhas ‹ › para navegar entre os meses */
export function MonthPicker({ month, onChange }: MonthPickerProps) {
  return (
    <div className="month-picker">
      <button aria-label="Mês anterior" onClick={() => onChange(shiftMonth(month, -1))}>
        ‹
      </button>
      <strong>{formatMonth(month)}</strong>
      <button aria-label="Próximo mês" onClick={() => onChange(shiftMonth(month, 1))}>
        ›
      </button>
    </div>
  );
}
