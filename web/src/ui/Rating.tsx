import { Star } from "lucide-react";

interface Props {
  value: number;
  count?: number;
  compact?: boolean;
}

export function Rating({ value, count, compact }: Props) {
  if (!value) return <span className="muted">Nuevo</span>;
  const label = `${value.toFixed(1).replace(".", ",")} de 5${count ? `, ${count} reseñas` : ""}`;
  return (
    <span aria-label={label} style={{ display: "inline-flex", alignItems: "center", gap: 4, fontWeight: 700 }}>
      <Star size={16} fill="#ffd166" stroke="#e0a800" aria-hidden />
      {value.toFixed(1).replace(".", ",")}
      {!compact && count ? <span className="muted" style={{ fontWeight: 500 }}>({count})</span> : null}
    </span>
  );
}
