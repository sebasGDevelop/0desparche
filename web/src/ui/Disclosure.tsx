import { ChevronDown } from "lucide-react";
import { useId, useState, type ReactNode } from "react";
import styles from "./Disclosure.module.css";

interface Props {
  summary: ReactNode;
  children: ReactNode;
  defaultOpen?: boolean;
  className?: string;
  plain?: boolean;
}

export function Disclosure({ summary, children, defaultOpen = false, className, plain }: Props) {
  const [open, setOpen] = useState(defaultOpen);
  const id = useId();
  return (
    <div className={[styles.box, plain && styles.plain, open && styles.isOpen, className].filter(Boolean).join(" ")}>
      <button type="button" className={styles.head} aria-expanded={open} aria-controls={id} onClick={() => setOpen((o) => !o)}>
        <span className={styles.summary}>{summary}</span>
        <ChevronDown size={20} aria-hidden className={styles.chevron} />
      </button>
      <div id={id} className={styles.panel} role="region">
        <div className={styles.clip}>
          <div className={styles.inner}>{children}</div>
        </div>
      </div>
    </div>
  );
}
