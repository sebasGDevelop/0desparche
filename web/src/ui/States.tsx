import type { ReactNode } from "react";

export function Empty({ icon, title, body, action }: { icon?: ReactNode; title: string; body?: string; action?: ReactNode }) {
  return (
    <div
      style={{
        textAlign: "center",
        padding: "40px 20px",
        border: "1.5px dashed var(--line-strong)",
        borderRadius: "var(--r-lg)",
        display: "flex",
        flexDirection: "column",
        alignItems: "center",
        gap: 10,
        background: "var(--card)",
      }}
    >
      {icon && <div style={{ color: "var(--ink-3)" }}>{icon}</div>}
      <h3>{title}</h3>
      {body && <p className="muted" style={{ maxWidth: 360 }}>{body}</p>}
      {action && <div style={{ marginTop: 6 }}>{action}</div>}
    </div>
  );
}

export function Skeleton({ height = 260, count = 3 }: { height?: number; count?: number }) {
  return (
    <div style={{ display: "grid", gap: 16, gridTemplateColumns: "repeat(auto-fill, minmax(260px, 1fr))" }} aria-busy="true" aria-label="Cargando">
      {Array.from({ length: count }, (_, i) => (
        <div key={i} className="skeleton" style={{ height, borderRadius: "var(--r-lg)" }} />
      ))}
    </div>
  );
}

export function ErrorBox({ message, retry }: { message: string; retry?: () => void }) {
  return (
    <div role="alert" style={{ background: "var(--red-soft)", color: "#8f1010", padding: 16, borderRadius: "var(--r-md)", fontWeight: 600, display: "flex", gap: 12, alignItems: "center", justifyContent: "space-between", flexWrap: "wrap" }}>
      <span>{message}</span>
      {retry && (
        <button onClick={retry} style={{ background: "none", border: 0, fontWeight: 800, textDecoration: "underline", cursor: "pointer", color: "inherit" }}>
          Intentar otra vez
        </button>
      )}
    </div>
  );
}
