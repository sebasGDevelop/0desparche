import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { EyeOff, LogOut, ShieldCheck } from "lucide-react";
import { useState, type FormEvent } from "react";
import { Link } from "react-router-dom";
import { useSession } from "@/app/session";
import { useToast } from "@/app/toast";
import { api, ApiError } from "@/data";
import { price } from "@/domain/format";
import type { PlanStatus } from "@/domain/types";
import { Button } from "@/ui/Button";
import { Field } from "@/ui/Field";
import { ErrorBox, Skeleton } from "@/ui/States";
import { StatusBadge } from "./StatusBadge";
import styles from "./Manage.module.css";

const DEMO_ADMIN = { email: "admin@0desparche.co", password: "admin123" };

function AdminLogin() {
  const { signIn } = useSession();
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [error, setError] = useState<string | null>(null);
  const [loading, setLoading] = useState(false);

  async function submit(e: FormEvent) {
    e.preventDefault();
    setLoading(true);
    setError(null);
    try {
      const session = await api.login({ email, password });
      if (session.user.role !== "admin") {
        setError("Esta cuenta no es del equipo de 0desparche");
        return;
      }
      signIn(session);
    } catch (err) {
      setError(err instanceof ApiError ? err.message : "No pudimos entrar");
    } finally {
      setLoading(false);
    }
  }

  return (
    <main className="page" style={{ maxWidth: 520 }}>
      <span className={styles.kicker}>
        <ShieldCheck size={18} aria-hidden /> Equipo 0desparche
      </span>
      <h1 className={styles.title}>Curaduría del catálogo</h1>
      <form onSubmit={submit} className={styles.form} noValidate>
        <Field label="Correo" type="email" autoComplete="email" value={email} onChange={(e) => setEmail(e.target.value)} />
        <Field label="Contraseña" type="password" autoComplete="current-password" value={password} onChange={(e) => setPassword(e.target.value)} />
        {error && (
          <p role="alert" className={styles.error}>
            {error}
          </p>
        )}
        <Button type="submit" block loading={loading}>
          Entrar
        </Button>
      </form>
      <button
        className={styles.demo}
        onClick={() => {
          setEmail(DEMO_ADMIN.email);
          setPassword(DEMO_ADMIN.password);
        }}
      >
        <strong>Usa la cuenta de equipo de demo</strong>
      </button>
    </main>
  );
}

export function AdminPage() {
  const { user, signOut } = useSession();
  const client = useQueryClient();
  const toast = useToast();
  const isAdmin = user?.role === "admin";
  const plans = useQuery({ queryKey: ["admin-planes"], queryFn: api.adminPlans, enabled: isAdmin });
  const change = useMutation({
    mutationFn: ({ id, status }: { id: number; status: PlanStatus }) => api.setPlanStatus(id, status),
    onSuccess: (plan) => {
      client.invalidateQueries();
      toast.show(plan.status === "publicado" ? `${plan.title} ya está publicado` : `${plan.title} quedó oculto`);
    },
  });

  if (!isAdmin) return <AdminLogin />;

  const list = plans.data ?? [];
  const pending = list.filter((p) => p.status === "pendiente").length;

  return (
    <main className="page">
      <header className={styles.head}>
        <div>
          <span className={styles.kicker}>
            <ShieldCheck size={18} aria-hidden /> Equipo 0desparche
          </span>
          <h1 className={styles.title}>Catálogo</h1>
          <p className="muted">{pending ? `${pending} por revisar` : "Todo revisado"}</p>
        </div>
        <Button small variant="secondary" icon={<LogOut size={16} aria-hidden />} onClick={signOut}>
          Salir
        </Button>
      </header>
      {plans.isLoading && <Skeleton count={4} height={72} />}
      {plans.error && <ErrorBox message={(plans.error as Error).message} retry={() => plans.refetch()} />}
      <ul className={styles.list}>
        {list.map((p) => (
          <li key={p.id} className={styles.row}>
            <div className={styles.rowMain}>
              {p.status === "publicado" ? <Link to={`/plan/${p.slug}`}>{p.title}</Link> : <strong>{p.title}</strong>}
              <span>
                {p.place}, {p.zone}, {price(p.price)}
              </span>
            </div>
            <StatusBadge status={p.status} />
            {p.status === "publicado" ? (
              <Button small variant="secondary" icon={<EyeOff size={16} aria-hidden />} onClick={() => change.mutate({ id: p.id, status: "oculto" })}>
                Ocultar
              </Button>
            ) : (
              <Button small variant="dark" onClick={() => change.mutate({ id: p.id, status: "publicado" })}>
                Publicar
              </Button>
            )}
          </li>
        ))}
      </ul>
    </main>
  );
}
