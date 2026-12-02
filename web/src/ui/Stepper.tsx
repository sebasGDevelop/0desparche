import { Minus, Plus } from "lucide-react";

interface Props {
  value: number;
  min: number;
  max: number;
  onChange: (value: number) => void;
  label: string;
}

const btn = {
  width: 48,
  height: 48,
  borderRadius: "50%",
  border: "1.5px solid var(--line-strong)",
  background: "var(--card)",
  display: "grid",
  placeItems: "center",
  cursor: "pointer",
} as const;

export function Stepper({ value, min, max, onChange, label }: Props) {
  return (
    <div style={{ display: "flex", alignItems: "center", gap: 16 }} role="group" aria-label={label}>
      <button style={btn} onClick={() => onChange(value - 1)} disabled={value <= min} aria-label="Una persona menos">
        <Minus size={20} aria-hidden />
      </button>
      <output aria-live="polite" style={{ fontFamily: "var(--font-display)", fontSize: "1.75rem", fontWeight: 800, minWidth: 32, textAlign: "center" }}>
        {value}
      </output>
      <button style={btn} onClick={() => onChange(value + 1)} disabled={value >= max} aria-label="Una persona más">
        <Plus size={20} aria-hidden />
      </button>
    </div>
  );
}
