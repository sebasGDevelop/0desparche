import type { PlanStatus } from "@/domain/types";
import styles from "./Manage.module.css";

const LABEL: Record<PlanStatus, string> = { publicado: "Publicado", pendiente: "En revisión", oculto: "Oculto" };

export function StatusBadge({ status }: { status: PlanStatus }) {
  return <span className={`${styles.badge} ${styles[status]}`}>{LABEL[status]}</span>;
}
