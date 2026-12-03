import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import {
  Camera,
  CheckCircle2,
  LogOut,
  ScanLine,
  Store,
  XCircle,
} from "lucide-react";
import { useState, type FormEvent } from "react";
import { Link } from "react-router-dom";
import { keys } from "@/app/queries";
import { useSession } from "@/app/session";
import { useToast } from "@/app/toast";
import { api, ApiError } from "@/data";
import { dayLabel, peopleLabel, price, timeLabel } from "@/domain/format";
import type { CheckinResult, PartnerBooking } from "@/domain/types";
import { Button } from "@/ui/Button";
import { Disclosure } from "@/ui/Disclosure";
import { Field } from "@/ui/Field";
import { Empty, ErrorBox, Skeleton } from "@/ui/States";
import { PartnerPlans } from "../manage/PartnerPlans";
import { Scanner } from "./Scanner";
import styles from "./PartnerPage.module.css";

const DEMO_PARTNER = { email: "laura@barrovivo.co", password: "aliado123" };

function PartnerLogin() {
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
      if (session.user.role !== "partner") {
        setError("Esta cuenta es de usuario. Usa una cuenta de aliado");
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
        <Store size={18} aria-hidden /> Para aliados
      </span>
      <h1 style={{ fontSize: "2.25rem", margin: "8px 0" }}>
        Pagas solo cuando llega un cliente
      </h1>
      <form onSubmit={submit} className={styles.loginForm} noValidate>
        <Field
          label="Correo del negocio"
          type="email"
          autoComplete="email"
          value={email}
          onChange={(e) => setEmail(e.target.value)}
        />
        <Field
          label="Contraseña"
          type="password"
          autoComplete="current-password"
          value={password}
          onChange={(e) => setPassword(e.target.value)}
        />
        {error && (
          <p role="alert" className={styles.error}>
            {error}
          </p>
        )}
        <Button type="submit" block loading={loading}>
          Entrar al panel
        </Button>
      </form>
      <button
        className={styles.demo}
        onClick={() => {
          setEmail(DEMO_PARTNER.email);
          setPassword(DEMO_PARTNER.password);
        }}
      >
        ¿Eres jurado? <strong>Usa el aliado de demo (taller Barro Vivo)</strong>
      </button>
      <Link to="/admin" className={styles.adminLink}>
        Entrar como equipo 0desparche
      </Link>
    </main>
  );
}

function Row({
  b,
  onArrive,
  onMiss,
  busy,
}: {
  b: PartnerBooking;
  onArrive?: () => void;
  onMiss?: () => void;
  busy?: boolean;
}) {
  return (
    <li className={styles.row}>
      <div className={styles.rowMain}>
        <strong>{b.guest}</strong>
        <span>
          {timeLabel(b.time)} con {peopleLabel(b.people)}
        </span>
        <span className={styles.code}>{b.code}</span>
      </div>
      {b.status === "asistida" ? (
        <span className={styles.arrived}>
          <CheckCircle2 size={16} aria-hidden /> Llegó
        </span>
      ) : b.status === "no_asistio" ? (
        <span className={styles.missed}>
          <XCircle size={16} aria-hidden /> No llegó
        </span>
      ) : onArrive ? (
        <div className={styles.rowActions}>
          {onMiss && (
            <Button small variant="secondary" onClick={onMiss} disabled={busy}>
              No llegó
            </Button>
          )}
          <Button small variant="dark" onClick={onArrive} loading={busy}>
            Marcar llegada
          </Button>
        </div>
      ) : null}
    </li>
  );
}

export function PartnerPage() {
  const { user, signOut, refresh } = useSession();
  const toast = useToast();
  const client = useQueryClient();
  const [code, setCode] = useState("");
  const [result, setResult] = useState<CheckinResult | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [scanning, setScanning] = useState(false);
  const isPartner = user?.role === "partner";
  const summary = useQuery({
    queryKey: keys.partner,
    queryFn: api.partnerSummary,
    enabled: isPartner,
  });

  const checkin = useMutation({
    mutationFn: (value: string) => api.checkin(value),
    onSuccess: (data) => {
      setResult(data);
      setError(null);
      setCode("");
      client.invalidateQueries({ queryKey: keys.partner });
      client.invalidateQueries({ queryKey: keys.bookings });
      refresh();
      toast.show(`Llegada registrada: ${data.guest}`);
    },
    onError: (e) => {
      setResult(null);
      setError(
        e instanceof ApiError ? e.message : "No pudimos registrar la llegada",
      );
    },
  });

  const miss = useMutation({
    mutationFn: (value: string) => api.noShow(value),
    onSuccess: (data) => {
      client.invalidateQueries({ queryKey: keys.partner });
      toast.show(`${data.guest} quedó como inasistencia`);
    },
    onError: (e) =>
      toast.show(
        e instanceof ApiError ? e.message : "No pudimos marcar la inasistencia",
      ),
  });

  if (!isPartner) return <PartnerLogin />;

  function submit(e: FormEvent) {
    e.preventDefault();
    const value = code.trim().toUpperCase();
    if (value.length < 4) {
      setError("Escribe el código que aparece debajo del QR del cliente");
      return;
    }
    checkin.mutate(value);
  }

  const s = summary.data;

  return (
    <main className={`page ${styles.page}`}>
      <header className={styles.head}>
        <div>
          <span className={styles.kicker}>
            <Store size={18} aria-hidden /> Panel del aliado
          </span>
          <h1>{s?.establishment ?? "Tu negocio"}</h1>
          {s && (
            <p className="muted">
              {s.zone}, comisión {Math.round(s.commission_rate * 100)} %
            </p>
          )}
        </div>
        <Button
          small
          variant="secondary"
          icon={<LogOut size={16} aria-hidden />}
          onClick={signOut}
        >
          Salir
        </Button>
      </header>

      {summary.isLoading && <Skeleton count={4} height={96} />}
      {summary.error && (
        <ErrorBox
          message={(summary.error as Error).message}
          retry={() => summary.refetch()}
        />
      )}

      {s && (
        <>
          <dl className={styles.kpis}>
            <div>
              <dt>Clientes que trajimos</dt>
              <dd>{s.guests}</dd>
            </div>
            <div>
              <dt>Ventas generadas</dt>
              <dd>{price(s.revenue)}</dd>
            </div>
            <div className={styles.highlight}>
              <dt>Comisión por pagar</dt>
              <dd>{price(s.commission_pending)}</dd>
            </div>
            <div>
              <dt>Comisión ya pagada</dt>
              <dd>{price(s.commission_paid)}</dd>
            </div>
          </dl>

          <section className={styles.checkin} aria-labelledby="registrar">
            <h2 id="registrar">
              <ScanLine size={24} aria-hidden /> Registrar llegada
            </h2>
            <form onSubmit={submit} className={styles.checkinForm}>
              <Field
                label="Código de reserva"
                value={code}
                onChange={(e) => setCode(e.target.value.toUpperCase())}
                placeholder="Ej: K7M2QX"
                autoCapitalize="characters"
                maxLength={10}
              />
              <div className={styles.checkinButtons}>
                <Button type="submit" loading={checkin.isPending}>
                  Confirmar llegada
                </Button>
                <Button
                  type="button"
                  variant="secondary"
                  icon={<Camera size={18} aria-hidden />}
                  onClick={() => setScanning(true)}
                >
                  Escanear QR
                </Button>
              </div>
            </form>
            {error && (
              <p role="alert" className={styles.error}>
                {error}
              </p>
            )}
            {result && (
              <div className={styles.result} role="status">
                <CheckCircle2 size={28} aria-hidden />
                <div>
                  <strong>
                    {result.guest} llegó con {peopleLabel(result.people)}
                  </strong>
                  <span>
                    +{result.points} pts, comisión {price(result.commission)}
                  </span>
                </div>
              </div>
            )}
          </section>

          <section className={styles.section} aria-labelledby="hoy">
            <h2 id="hoy">Reservas de hoy</h2>
            {s.today.length === 0 ? (
              <Empty
                title="Hoy no hay reservas"
                body="Cuando alguien reserve para hoy aparecerá aquí."
              />
            ) : (
              <ul className={styles.list}>
                {s.today.map((b) => (
                  <Row
                    key={b.code}
                    b={b}
                    busy={
                      (checkin.isPending && checkin.variables === b.code) ||
                      (miss.isPending && miss.variables === b.code)
                    }
                    onArrive={() => checkin.mutate(b.code)}
                    onMiss={() => {
                      if (
                        window.confirm(
                          `¿${b.guest} no llegó? Pierde 20 puntos.`,
                        )
                      )
                        miss.mutate(b.code);
                    }}
                  />
                ))}
              </ul>
            )}
          </section>

          <div className={styles.stack}>
            <PartnerPlans />
            <Disclosure
              summary={
                <span className={styles.dHead}>
                  Próximas reservas{" "}
                  <span className={styles.count}>{s.upcoming.length}</span>
                </span>
              }
            >
              {s.upcoming.length === 0 ? (
                <p className="muted">Sin reservas próximas por ahora.</p>
              ) : (
                <ul className={styles.list}>
                  {s.upcoming.map((b) => (
                    <li key={b.code} className={styles.row}>
                      <div className={styles.rowMain}>
                        <strong>{b.guest}</strong>
                        <span>
                          {dayLabel(b.day)} a las {timeLabel(b.time)} con{" "}
                          {peopleLabel(b.people)}
                        </span>
                      </div>
                      <span className={styles.amount}>{price(b.total)}</span>
                    </li>
                  ))}
                </ul>
              )}
            </Disclosure>

            <Disclosure
              summary={
                <span className={styles.dHead}>
                  Últimas asistencias{" "}
                  <span className={styles.count}>{s.recent.length}</span>
                </span>
              }
            >
              <ul className={styles.list}>
                {s.recent.map((b) => (
                  <li key={b.code} className={styles.row}>
                    <div className={styles.rowMain}>
                      <strong>{b.guest}</strong>
                      <span>
                        {dayLabel(b.day)} con {peopleLabel(b.people)}
                      </span>
                    </div>
                    <span className={styles.amount}>{price(b.total)}</span>
                  </li>
                ))}
              </ul>
            </Disclosure>
          </div>
        </>
      )}

      <Scanner
        open={scanning}
        onClose={() => setScanning(false)}
        onCode={(value) => {
          setScanning(false);
          setCode(value);
          checkin.mutate(value);
        }}
      />
    </main>
  );
}
