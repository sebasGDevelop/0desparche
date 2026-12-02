import { Button } from "./Button";
import { Sheet } from "./Sheet";

interface Props {
  open: boolean;
  title: string;
  body: string;
  confirm: string;
  cancel?: string;
  danger?: boolean;
  loading?: boolean;
  onConfirm: () => void;
  onClose: () => void;
}

export function Confirm({ open, title, body, confirm, cancel = "Mejor no", danger, loading, onConfirm, onClose }: Props) {
  return (
    <Sheet open={open} title={title} onClose={onClose}>
      <p style={{ color: "var(--ink-2)" }}>{body}</p>
      <div style={{ display: "flex", gap: 10, flexWrap: "wrap" }}>
        <Button variant={danger ? "dark" : "primary"} onClick={onConfirm} loading={loading} style={{ flex: 1 }}>
          {confirm}
        </Button>
        <Button variant="secondary" onClick={onClose} style={{ flex: 1 }}>
          {cancel}
        </Button>
      </div>
    </Sheet>
  );
}
