import { useMutation, useQueryClient } from "@tanstack/react-query";
import { CalendarDays, QrCode, Star, Ticket } from "lucide-react";
import { useState } from "react";
import { Link } from "react-router-dom";
import { keys, useBookings } from "@/app/queries";
import { useSession } from "@/app/session";
import { useToast } from "@/app/toast";
import { api, ApiError } from "@/data";
import { today } from "@/domain/clock";
import { dayLabel, peopleLabel, price, timeLabel } from "@/domain/format";
import type { Booking } from "@/domain/types";
import { Button, ButtonLink } from "@/ui/Button";
import { Confirm } from "@/ui/Confirm";
import { Cover } from "@/ui/Cover";
import { Empty, ErrorBox, Skeleton } from "@/ui/States";
import { ReviewSheet } from "./ReviewSheet";
import styles from "./TripsPage.module.css";

const STATUS: Record<string, string> = { confirmada: "Confirmada", asistida: "Asististe", cancelada: "Cancelada", no_asistio: "No llegaste" };

export function TripsPage() {
  const { user, askAuth, refresh } = useSession();
  const { data, isLoading, error, refetch } = useBookings();
  const [tab, setTab] = useState<"proximos" | "historial">("proximos");
  const [cancelling, setCancelling] = useState<Booking | null>(null);
  const [reviewing, setReviewing] = useState<Booking | null>(null);
  const client = useQueryClient();
  const toast = useToast();

  const cancel = useMutation({
    mutationFn: (code: string) => api.cancel(code),
    onSuccess: () => {
      client.invalidateQueries({ queryKey: keys.bookings });
      client.invalidateQueries({ queryKey: ["disponibilidad"] });
      toast.show("Reserva cancelada. No te cobramos nada");
      setCancelling(null);
    },
    onError: (e) => {
      toast.show(e instanceof ApiError ? e.message : "No pudimos cancelar", "error");
      setCancelling(null);
    },
  });

  if (!user)
    return (
      <main className="page">
        <h1 className={styles.title}>Mis planes</h1>
        <Empty
          icon={<Ticket size={36} />}
          title="Aquí verás tus reservas"
          body="Entra a tu cuenta para ver tus próximos planes, tus QR y tu historial."
          action={<Button onClick={() => askAuth("Entra para ver tus planes")}>Entrar o crear cuenta</Button>}
        />
      </main>
    );

  const t = today();
  const upcoming = (data ?? []).filter((b) => b.status === "confirmada" && b.day >= t);
  const history = (data ?? []).filter((b) => !(b.status === "confirmada" && b.day >= t)).reverse();
  const list = tab === "proximos" ? upcoming : history;
  const pendingReviews = history.filter((b) => b.can_review).length;

  return (
    <main className="page">
      <h1 className={styles.title}>Mis planes</h1>
      <div className={styles.tabs} role="tablist" aria-label="Tus reservas">
        <button role="tab" aria-selected={tab === "proximos"} onClick={() => setTab("proximos")}>
          Próximos <span>{upcoming.length}</span>
        </button>
        <button role="tab" aria-selected={tab === "historial"} onClick={() => setTab("historial")}>
          Historial {pendingReviews > 0 && <span className={styles.dot}>{pendingReviews} por reseñar</span>}
        </button>
      </div>

      {isLoading && <Skeleton count={2} height={140} />}
      {error && <ErrorBox message={(error as Error).message} retry={() => refetch()} />}
      {data && list.length === 0 && (
        <Empty
          icon={<CalendarDays size={36} />}
          title={tab === "proximos" ? "No tienes planes próximos" : "Todavía no hay historial"}
          body={tab === "proximos" ? "Responde 3 preguntas y en un minuto tienes plan." : "Cuando asistas a un plan aparecerá aquí."}
          action={<ButtonLink to="/">Buscar un plan</ButtonLink>}
        />
      )}
      <ul className={styles.list}>
        {list.map((b) => (
          <li key={b.code} className={styles.item}>
            <Cover cover={b.experience.cover} category={b.experience.category} slug={b.experience.slug} photo={b.experience.photo} className={styles.thumb} />
            <div className={styles.body}>
              <div className={styles.row}>
                <Link to={`/plan/${b.experience.slug}`} className={styles.name}>
                  {b.experience.title}
                </Link>
                <span className={`${styles.status} ${styles[b.status]}`}>{STATUS[b.status]}</span>
              </div>
              <p className={styles.meta}>
                {dayLabel(b.day)} a las {timeLabel(b.time)}
              </p>
              <p className={styles.meta}>
                {peopleLabel(b.people)} con total de {price(b.total)}
              </p>
              <div className={styles.actions}>
                {b.status === "confirmada" && (
                  <ButtonLink to={`/reserva/${b.code}`} small variant="dark" icon={<QrCode size={16} aria-hidden />}>
                    Ver QR
                  </ButtonLink>
                )}
                {b.status === "confirmada" &&
                  (b.can_cancel ? (
                    <Button small variant="secondary" onClick={() => setCancelling(b)}>
                      Cancelar
                    </Button>
                  ) : (
                    <span className={styles.note}>Ya no se puede cancelar gratis</span>
                  ))}
                {b.can_review && (
                  <Button small icon={<Star size={16} aria-hidden />} onClick={() => setReviewing(b)}>
                    Dejar reseña
                  </Button>
                )}
              </div>
            </div>
          </li>
        ))}
      </ul>

      <Confirm
        open={!!cancelling}
        title="¿Cancelar esta reserva?"
        body={cancelling ? `${cancelling.experience.title}, ${dayLabel(cancelling.day).toLowerCase()} a las ${timeLabel(cancelling.time)}. Liberamos tus cupos y no te cobramos nada.` : ""}
        confirm="Sí, cancelar"
        cancel="No, la mantengo"
        danger
        loading={cancel.isPending}
        onConfirm={() => cancelling && cancel.mutate(cancelling.code)}
        onClose={() => setCancelling(null)}
      />
      <ReviewSheet
        booking={reviewing}
        onClose={() => setReviewing(null)}
        onDone={() => {
          setReviewing(null);
          refresh();
        }}
      />
    </main>
  );
}
