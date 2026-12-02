import type { ButtonHTMLAttributes, ReactNode } from "react";
import { Link } from "react-router-dom";
import styles from "./Button.module.css";

type Variant = "primary" | "dark" | "secondary" | "ghost" | "danger";

interface Props extends ButtonHTMLAttributes<HTMLButtonElement> {
  variant?: Variant;
  small?: boolean;
  block?: boolean;
  loading?: boolean;
  icon?: ReactNode;
}

function classes(variant: Variant, small?: boolean, block?: boolean, extra?: string) {
  return [styles.btn, styles[variant], small && styles.small, block && styles.block, extra].filter(Boolean).join(" ");
}

export function Button({ variant = "primary", small, block, loading, icon, children, className, disabled, ...rest }: Props) {
  return (
    <button className={classes(variant, small, block, className)} disabled={disabled || loading} aria-busy={loading} {...rest}>
      {loading ? <span className={styles.spinner} aria-hidden /> : icon}
      {children}
    </button>
  );
}

interface LinkProps {
  to: string;
  variant?: Variant;
  small?: boolean;
  block?: boolean;
  icon?: ReactNode;
  children: ReactNode;
  className?: string;
}

export function ButtonLink({ to, variant = "primary", small, block, icon, children, className }: LinkProps) {
  return (
    <Link to={to} className={classes(variant, small, block, className)}>
      {icon}
      {children}
    </Link>
  );
}
