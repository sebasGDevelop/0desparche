import { CheckCircle2, AlertCircle, X } from "lucide-react";
import { createContext, useCallback, useContext, useState, type ReactNode } from "react";
import styles from "./toast.module.css";

type Kind = "ok" | "error";

interface Toast {
  id: number;
  kind: Kind;
  text: string;
  action?: { label: string; run: () => void };
}

interface ToastValue {
  show: (text: string, kind?: Kind, action?: Toast["action"]) => void;
}

const Ctx = createContext<ToastValue>({ show: () => undefined });

let counter = 0;

export function ToastProvider({ children }: { children: ReactNode }) {
  const [toasts, setToasts] = useState<Toast[]>([]);
  const dismiss = useCallback((id: number) => setToasts((all) => all.filter((t) => t.id !== id)), []);
  const show = useCallback(
    (text: string, kind: Kind = "ok", action?: Toast["action"]) => {
      const id = ++counter;
      setToasts((all) => [...all.slice(-2), { id, kind, text, action }]);
      window.setTimeout(() => dismiss(id), action ? 6000 : 4000);
    },
    [dismiss],
  );
  return (
    <Ctx.Provider value={{ show }}>
      {children}
      <div className={styles.region} role="status" aria-live="polite">
        {toasts.map((t) => (
          <div key={t.id} className={`${styles.toast} ${t.kind === "error" ? styles.error : ""}`}>
            {t.kind === "ok" ? <CheckCircle2 size={20} aria-hidden /> : <AlertCircle size={20} aria-hidden />}
            <span className={styles.text}>{t.text}</span>
            {t.action && (
              <button
                className={styles.action}
                onClick={() => {
                  t.action!.run();
                  dismiss(t.id);
                }}
              >
                {t.action.label}
              </button>
            )}
            <button className={styles.close} onClick={() => dismiss(t.id)} aria-label="Cerrar aviso">
              <X size={18} aria-hidden />
            </button>
          </div>
        ))}
      </div>
    </Ctx.Provider>
  );
}

export function useToast(): ToastValue {
  return useContext(Ctx);
}
