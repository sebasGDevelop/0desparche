import { Check } from "lucide-react";
import styles from "@/ui/Choice.module.css";

interface Props<T extends string | number> {
  legend: string;
  options: { value: T; label: string }[];
  value: T[];
  onChange: (value: T[]) => void;
}

export function MultiChoice<T extends string | number>({ legend, options, value, onChange }: Props<T>) {
  return (
    <fieldset className={styles.group}>
      <legend className={styles.legend}>{legend}</legend>
      <div className={styles.options}>
        {options.map((option) => {
          const selected = value.includes(option.value);
          return (
            <label key={String(option.value)} className={[styles.chip, styles.small, selected && styles.selected].filter(Boolean).join(" ")}>
              <input
                type="checkbox"
                checked={selected}
                onChange={() => onChange(selected ? value.filter((v) => v !== option.value) : [...value, option.value])}
              />
              {selected && <Check size={16} strokeWidth={3} className={styles.check} aria-hidden />}
              {option.label}
            </label>
          );
        })}
      </div>
    </fieldset>
  );
}
