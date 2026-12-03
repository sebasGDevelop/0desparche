import { useMutation, useQueryClient } from "@tanstack/react-query";
import { ArrowLeft, CalendarDays, Clock, Ticket, Users } from "lucide-react";
import { useEffect, useMemo, useState } from "react";
import { Link, useNavigate, useParams } from "react-router-dom";
import { keys, useAvailability, usePlan, useRewards } from "@/app/queries";
import { useSession } from "@/app/session";
import { useToast } from "@/app/toast";
import { api, ApiError } from "@/data";
import { addDays, startsInHours, today, weekday } from "@/domain/clock";
import { dayChip, dayLabel, peopleLabel, price, timeLabel } from "@/domain/format";
import { Button } from "@/ui/Button";
import { Cover } from "@/ui/Cover";
import { Stepper } from "@/ui/Stepper";
import { ErrorBox, Skeleton } from "@/ui/States";
import styles from "./BookingPage.module.css";

export function BookingPage() {
  const { slug = "" } = useParams();
  const navigate = useNavigate();
  const toast = useToast();
  const client = useQueryClient();
  const { user, askAuth, refresh } = useSession();
  const { data: plan, isLoading, error } = usePlan(slug);
  const rewards = useRewards();

  const days = useMemo(() => Array.from({ length: 14 }, (_, i) => addDays(today(), i)), []);
  const openDays = useMemo(() => days.filter((d) => plan?.weekdays.includes(weekday(d))), [days, plan]);
  const [day, setDay] = useState<string | null>(null);
  const [time, setTime] = useState<string | null>(null);
  const [people, setPeople] = useState(2);
  const [coupon, setCoupon] = useState<string | null>(null);
  const [formError, setFormError] = useState<string | null>(null);

  useEffect(() => {
    if (plan && !day && openDays.length) setDay(openDays.find((d) => d !== today() || plan.times.some((t) => startsInHours(d, t) > 0.5)) ?? openDays[0]);
    if (plan) setPeople((p) => Math.min(Math.max(p, plan.min_people), plan.max_people));
  }, [plan, openDays, day]);

  const availability = useAvailability(slug, day ?? today());
  const slots = day ? availability.data?.slots ?? [] : [];

  useEffect(() => {
    if (time && !slots.some((s) => s.time === time && s.spots >= people)) setTime(null);
  }, [slots, time, people]);

  const coupons = (rewards.data?.coupons ?? []).filter((c) => !c.used);
  const chosenCoupon = coupons.find((c) => c.code === coupon);
  const subtotal = (plan?.final_price ?? 0) * people;
  const total = chosenCoupon ? Math.round((subtotal * (100 - chosenCoupon.percent)) / 100 / 100) * 100 : subtotal;

  const book = useMutation({
    mutationFn: () => api.book({ experience_id: plan!.id, day: day!, time: time!, people, coupon }),
    onSuccess: (booking) => {
      client.invalidateQueries({ queryKey: keys.bookings });
      client.invalidateQueries({ queryKey: keys.rewards });
      client.invalidateQueries({ queryKey: ["disponibilidad"] });
      refresh();
      navigate(`/reserva/${booking.code}?nueva=1`, { replace: true });
    },
    onError: (e) => {
      setFormError(e instanceof ApiError ? e.message : "No pudimos reservar, intenta otra vez");
      client.invalidateQueries({ queryKey: ["disponibilidad"] });
    },
  });

  function submit() {
    setFormError(null);
    if (!day || !time) {
      setFormError(!day ? "Elige un día" : "Elige una hora para continuar");
      return;
    }
    if (!user) {
      askAuth("Crea tu cuenta para confirmar", () => book.mutate());
      return;
    }
    if (user.role !== "user") {
      toast.show("Esta cuenta no puede reservar. Usa una cuenta personal", "error");
      return;
    }
    book.mutate();
  }

  if (isLoading)
    return (
      <main className="page">
        <Skeleton count={1} height={420} />
      </main>
    );
  if (error || !plan)
    return (
      <main className="page">
        <ErrorBox message={(error as Error)?.message ?? "No encontramos el plan"} />
      </main>
    );

  const step = !day ? 1 : !time ? 2 : 3;

  return (
    <main className={`page ${styles.page}`}>
      <Link to={`/plan/${plan.slug}`} className={styles.back}>
        <ArrowLeft size={18} aria-hidden />
        Volver al plan
      </Link>
      <h1 className={styles.title}>Reserva tu plan</h1>
      <p className={styles.progress} aria-live="polite">
        Paso {step} de 3 <span>{step === 1 ? "Elige el día" : step === 2 ? "Elige la hora" : "Revisa y confirma"}</span>
      </p>

      <div className={styles.layout}>
        <div className={styles.form}>
          <section className={styles.block} aria-labelledby="paso-dia">
            <h2 id="paso-dia">
              <span className={styles.num}>1</span>¿Qué día?
            </h2>
            <div className={styles.days} role="radiogroup" aria-labelledby="paso-dia">
              {days.map((d) => {
                const open = openDays.includes(d);
                const chip = dayChip(d);
                const selected = d === day;
                return (
                  <button
                    key={d}
                    role="radio"
                    aria-checked={selected}
                    disabled={!open}
                    className={`${styles.day} ${selected ? styles.on : ""}`}
                    onClick={() => {
                      setDay(d);
                      setFormError(null);
                    }}
                    aria-label={`${dayLabel(d)}${open ? "" : ", cerrado"}`}
                  >
                    <span>{chip.top}</span>
                    <strong>{chip.bottom}</strong>
                    {!open && <em>Cerrado</em>}
                  </button>
                );
              })}
            </div>
          </section>

          <section className={styles.block} aria-labelledby="paso-hora">
            <h2 id="paso-hora">
              <span className={styles.num}>2</span>¿A qué hora?
            </h2>
            {availability.isLoading ? (
              <Skeleton count={1} height={48} />
            ) : slots.length === 0 ? (
              <p className={styles.empty}>Ya no quedan horarios para este día. Prueba con otro.</p>
            ) : (
              <div className={styles.times} role="radiogroup" aria-labelledby="paso-hora">
                {slots.map((s) => {
                  const full = s.spots < people;
                  return (
                    <button
                      key={s.time}
                      role="radio"
                      aria-checked={time === s.time}
                      disabled={full}
                      className={`${styles.time} ${time === s.time ? styles.on : ""}`}
                      onClick={() => {
                        setTime(s.time);
                        setFormError(null);
                      }}
                    >
                      <strong>{timeLabel(s.time)}</strong>
                      <span>{s.spots === 0 ? "Lleno" : full ? `Solo ${s.spots} cupos` : s.spots <= 4 ? `Quedan ${s.spots}` : "Disponible"}</span>
                    </button>
                  );
                })}
              </div>
            )}
          </section>

          <section className={styles.block} aria-labelledby="paso-personas">
            <h2 id="paso-personas">
              <span className={styles.num}>3</span>¿Cuántas personas?
            </h2>
            <div className={styles.peopleRow}>
              <Stepper value={people} min={plan.min_people} max={plan.max_people} onChange={setPeople} label="Número de personas" />
              <span className="sr-only">
                De {plan.min_people} a {plan.max_people} personas
              </span>
            </div>
          </section>

          {user && coupons.length > 0 && (
            <section className={styles.block} aria-labelledby="paso-cupon">
              <h2 id="paso-cupon">
                <Ticket size={20} aria-hidden /> Tus cupones
              </h2>
              <div className={styles.coupons}>
                {coupons.map((c) => (
                  <button key={c.code} className={`${styles.coupon} ${coupon === c.code ? styles.on : ""}`} aria-pressed={coupon === c.code} onClick={() => setCoupon(coupon === c.code ? null : c.code)}>
                    {c.title}
                  </button>
                ))}
              </div>
            </section>
          )}
        </div>

        <aside className={styles.summary} aria-label="Resumen de tu reserva">
          <div className={styles.summaryCard}>
            <div className={styles.planRow}>
              <Cover cover={plan.cover} category={plan.category} slug={plan.slug} photo={plan.photo} className={styles.thumb} />
              <div>
                <strong>{plan.title}</strong>
                <span className="muted">{plan.place}</span>
              </div>
            </div>
            <ul className={styles.lines}>
              <li>
                <CalendarDays size={18} aria-hidden />
                {day ? dayLabel(day) : "Sin día"}
              </li>
              <li>
                <Clock size={18} aria-hidden />
                {time ? timeLabel(time) : "Sin hora"}
              </li>
              <li>
                <Users size={18} aria-hidden />
                {peopleLabel(people)} por {price(plan.final_price)}
              </li>
            </ul>
            {chosenCoupon && (
              <p className={styles.discount}>
                Cupón aplicado: {chosenCoupon.title}
              </p>
            )}
            <div className={styles.total}>
              <span>Total a pagar en el lugar</span>
              <strong>{price(total)}</strong>
            </div>
            {formError && (
              <p role="alert" className={styles.error}>
                {formError}
              </p>
            )}
            <Button block onClick={submit} loading={book.isPending} className={styles.confirm}>
              Confirmar reserva
            </Button>
            <p className={styles.fine}>Cancelas gratis hasta {plan.cancel_hours} h antes</p>
          </div>
        </aside>
      </div>
    </main>
  );
}
