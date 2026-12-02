import { Check } from "lucide-react";
import { useId } from "react";
import styles from "./Choice.module.css";

interface Option<T extends string | number> {
  value: T;
  label: string;
}

interface Props<T extends string | number> {
  legend: string;
  hideLegend?: boolean;
  options: Option<T>[];
  value: T | null;
  onChange: (value: T) => void;
  scroll?: boolean;
  small?: boolean;
  allowClear?: boolean;
}

export function ChoiceGroup<T extends string | number>({
  legend,
  hideLegend,
  options,
  value,
  onChange,
  scroll,
  small,
  allowClear,
}: Props<T>) {
  const name = useId();
  return (
    <fieldset className={styles.group}>
      <legend className={hideLegend ? "sr-only" : styles.legend}>{legend}</legend>
      <div className={[styles.options, scroll && styles.scroll].filter(Boolean).join(" ")}>
        {options.map((option) => {
          const selected = option.value === value;
          return (
            <label key={String(option.value)} className={[styles.chip, selected && styles.selected, small && styles.small].filter(Boolean).join(" ")}>
              <input
                type={allowClear ? "checkbox" : "radio"}
                name={name}
                checked={selected}
                onChange={() => onChange(option.value)}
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
