import { CalendarPlus, Check, MapPin, Share2 } from "lucide-react";
import { useParams, useSearchParams } from "react-router-dom";
import { useBooking } from "@/app/queries";
import { useSession } from "@/app/session";
import { useToast } from "@/app/toast";
import { dayLabel, peopleLabel, price, timeLabel } from "@/domain/format";
import { sharePlan } from "@/features/plan/PlanPage";
import { Button, ButtonLink } from "@/ui/Button";
import { Empty, ErrorBox, Skeleton } from "@/ui/States";
import { downloadIcs } from "./calendar";
import { Qr, qrValue } from "./Qr";
import { MASCOT } from "@/ui/props3d";
import styles from "./ConfirmationPage.module.css";

const STATUS: Record<string, string> = {
  confirmada: "Confirmada",
  asistida: "Ya asististe",
  cancelada: "Cancelada",
};

export function ConfirmationPage() {
  const { code = "" } = useParams();
  const [params] = useSearchParams();
  const fresh = params.get("nueva") === "1";
  const { user, askAuth } = useSession();
  const toast = useToast();
  const { data: booking, isLoading, error } = useBooking(code);

  if (!user)
    return (
      <main className="page">
        <Empty title="Entra para ver tu reserva" action={<Button onClick={() => askAuth("Entra para ver tu reserva")}>Entrar</Button>} />
      </main>
    );
  if (isLoading)
    return (
      <main className="page">
        <Skeleton count={1} height={480} />
      </main>
    );
  if (error || !booking)
    return (
      <main className="page">
        <ErrorBox message={(error as Error)?.message ?? "No encontramos esa reserva"} />
      </main>
    );

  const exp = booking.experience;
  const shareUrl = `${window.location.origin}${window.location.pathname}#/plan/${exp.slug}`;

  return (
    <main className={`page ${styles.page}`}>
      {fresh ? (
        <header className={styles.head}>
          <span className={styles.celebrate} aria-hidden>
            <img src={MASCOT} alt="" />
            <span className={styles.check}>
              <Check size={26} strokeWidth={3} />
            </span>
          </span>
          <h1>¡Plan reservado!</h1>
          <p className="muted">Muestra este QR al llegar. También lo tienes guardado en Mis planes.</p>
        </header>
      ) : (
        <header className={styles.head}>
          <h1>Tu reserva</h1>
          <p className={`${styles.status} ${styles[booking.status]}`}>{STATUS[booking.status]}</p>
        </header>
      )}

      <section className={styles.ticket} aria-label="Tu entrada">
        <div className={styles.qrSide}>
          {booking.status === "confirmada" ? (
            <Qr value={qrValue(booking.code)} label={`Código QR de la reserva ${booking.code}`} />
          ) : (
            <div className={styles.qrOff}>{STATUS[booking.status]}</div>
          )}
          <p className={styles.code}>
            Código <strong>{booking.code}</strong>
          </p>
        </div>
        <div className={styles.info}>
          <h2>{exp.title}</h2>
          <p className={styles.where}>
            <MapPin size={16} aria-hidden />
            {exp.place} en {exp.zone}
          </p>
          <dl className={styles.facts}>
            <div>
              <dt>Día</dt>
              <dd>{dayLabel(booking.day)}</dd>
            </div>
            <div>
              <dt>Hora</dt>
              <dd>{timeLabel(booking.time)}</dd>
            </div>
            <div>
              <dt>Personas</dt>
              <dd>{peopleLabel(booking.people)}</dd>
            </div>
            <div>
              <dt>Pagas en el lugar</dt>
              <dd>{price(booking.total)}</dd>
            </div>
          </dl>
        </div>
      </section>

      <div className={styles.actions}>
        {booking.status === "confirmada" && (
          <Button variant="dark" icon={<CalendarPlus size={20} aria-hidden />} onClick={() => downloadIcs(booking)}>
            Agregar al calendario
          </Button>
        )}
        <Button variant="secondary" icon={<Share2 size={20} aria-hidden />} onClick={() => sharePlan(exp.title, shareUrl, (t) => toast.show(t))}>
          Invitar a mi parche
        </Button>
        <ButtonLink to="/mis-planes" variant="ghost">
          Ver mis planes
        </ButtonLink>
      </div>
      {booking.status === "confirmada" && <p className={styles.fine}>Si no puedes ir, cancela gratis desde Mis planes hasta 24 horas antes.</p>}
    </main>
  );
}
