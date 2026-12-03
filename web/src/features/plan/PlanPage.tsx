import { Activity, ArrowLeft, BadgeCheck, Check, Clock, Columns2, MapPin, Share2, Users } from "lucide-react";
import { useEffect, useState } from "react";
import { Link, useNavigate, useParams } from "react-router-dom";
import { usePlan } from "@/app/queries";
import { useToast } from "@/app/toast";
import { api } from "@/data";
import { duration, price } from "@/domain/format";
import { COMPANION_LABEL, EFFORT_LABEL } from "@/domain/options";
import { ButtonLink } from "@/ui/Button";
import { Cover } from "@/ui/Cover";
import { Disclosure } from "@/ui/Disclosure";
import { FavoriteButton } from "@/ui/FavoriteButton";
import { Rating } from "@/ui/Rating";
import { Empty, ErrorBox, Skeleton } from "@/ui/States";
import styles from "./PlanPage.module.css";

const DAYS = ["lun", "mar", "mié", "jue", "vie", "sáb", "dom"];

function daysLabel(weekdays: number[]): string {
  if (weekdays.length === 7) return "Todos los días";
  return weekdays.map((d) => DAYS[d]).join(", ");
}

export async function sharePlan(title: string, url: string, notify: (text: string) => void) {
  const text = `Mira este plan en 0desparche: ${title}`;
  if (navigator.share) {
    try {
      await navigator.share({ title, text, url });
      return;
    } catch {
      return;
    }
  }
  try {
    await navigator.clipboard.writeText(`${text} ${url}`);
    notify("Copiamos el enlace, pégalo en el chat de tu parche");
  } catch {
    notify("No pudimos copiar el enlace");
  }
}

export function PlanPage() {
  const { slug = "" } = useParams();
  const navigate = useNavigate();
  const toast = useToast();
  const { data: plan, isLoading, error, refetch } = usePlan(slug);
  const [reviewsOpen, setReviewsOpen] = useState(false);

  useEffect(() => {
    if (plan) api.track("vista_plan", { plan: plan.slug });
  }, [plan]);

  if (isLoading)
    return (
      <main className="page">
        <Skeleton count={1} height={360} />
      </main>
    );
  if (error || !plan)
    return (
      <main className="page">
        {error && (error as { status?: number }).status === 404 ? (
          <Empty title="Este plan ya no está disponible" body="Puede que el aliado lo haya pausado. Te mostramos otros parecidos." action={<ButtonLink to="/explorar" variant="dark">Ver otros planes</ButtonLink>} />
        ) : (
          <ErrorBox message={(error as Error)?.message ?? "No pudimos cargar el plan"} retry={() => refetch()} />
        )}
      </main>
    );

  const url = window.location.href;

  return (
    <main className={`page ${styles.page}`}>
      <button className={styles.back} onClick={() => (window.history.length > 1 ? navigate(-1) : navigate("/explorar"))}>
        <ArrowLeft size={18} aria-hidden />
        Volver
      </button>

      <div className={styles.layout}>
        <article className={styles.main}>
          <div className={styles.hero}>
            <Cover cover={plan.cover} category={plan.category} slug={plan.slug} photo={plan.photo} className={styles.cover} alt={plan.title} />
            <div className={styles.heroActions}>
              <button className={styles.round} onClick={() => sharePlan(plan.title, url, (t) => toast.show(t)).then(() => api.track("compartir", { plan: plan.slug }))} aria-label="Compartir plan">
                <Share2 size={20} aria-hidden />
              </button>
              <FavoriteButton planId={plan.id} title={plan.title} />
            </div>
          </div>

          <h1 className={styles.title}>{plan.title}</h1>
          <div className={styles.metaRow}>
            <a href="#resenas" className={styles.ratingLink} aria-label={`Calificación ${plan.rating}, ver reseñas`} onClick={() => setReviewsOpen(true)}>
              <Rating value={plan.rating} count={plan.review_count} />
            </a>
            <span className={styles.where}>
              <MapPin size={16} aria-hidden />
              {plan.zone}
            </span>
          </div>
          <p className={styles.tagline}>{plan.tagline}</p>

          <ul className={styles.chips} aria-label="Lo básico">
            <li>
              <Clock size={16} aria-hidden />
              {duration(plan.duration_min)}
            </li>
            <li>
              <Activity size={16} aria-hidden />
              {EFFORT_LABEL[plan.effort] ?? "Suave"}
            </li>
            <li>
              <Users size={16} aria-hidden />
              {plan.min_people === plan.max_people ? plan.min_people : `${plan.min_people} a ${plan.max_people}`}
            </li>
            <li>
              <Link to={`/comparar/${plan.slug}`} aria-label="Comparar con otro plan" className={styles.compare}>
                <Columns2 size={16} aria-hidden />
                Comparar
              </Link>
            </li>
          </ul>

          <div className={styles.more}>
            <Disclosure plain summary={<span className={styles.dHead}>Qué incluye</span>}>
              <ul className={styles.includes}>
                {plan.includes.map((item) => (
                  <li key={item}>
                    <Check size={18} aria-hidden />
                    {item}
                  </li>
                ))}
              </ul>
            </Disclosure>
            <Disclosure plain summary={<span className={styles.dHead}>Detalles</span>}>
              <p className={styles.description}>{plan.description}</p>
              <dl className={styles.facts}>
                <div>
                  <dt>Días</dt>
                  <dd>{daysLabel(plan.weekdays)}</dd>
                </div>
                <div>
                  <dt>Ideal</dt>
                  <dd>{plan.companions.map((c) => COMPANION_LABEL[c]).join(", ")}</dd>
                </div>
                <div>
                  <dt>Cancelación</dt>
                  <dd>Gratis hasta {plan.cancel_hours} h antes</dd>
                </div>
              </dl>
            </Disclosure>
            <Disclosure plain summary={<span className={styles.dHead}>Cómo llegar</span>}>
              <p className={styles.description}>
                {plan.place}, {plan.address}, {plan.zone}
              </p>
              <a className={styles.mapLink} href={`https://www.google.com/maps/dir/?api=1&destination=${plan.lat},${plan.lng}`} target="_blank" rel="noreferrer">
                <MapPin size={18} aria-hidden />
                Abrir en el mapa
              </a>
            </Disclosure>
            <div id="resenas">
              <Disclosure key={reviewsOpen ? "abierto" : "cerrado"} defaultOpen={reviewsOpen} plain summary={<span className={styles.dHead}>Reseñas verificadas ({plan.reviews.length})</span>}>
                {plan.reviews.length === 0 ? (
                  <p>Todavía no hay reseñas.</p>
                ) : (
                  <ul className={styles.reviews}>
                    {plan.reviews.map((r) => (
                      <li key={r.id}>
                        <div className={styles.reviewHead}>
                          <span className={styles.avatar} aria-hidden>
                            {r.author.charAt(0)}
                          </span>
                          <div>
                            <strong>{r.author}</strong>
                            <span className={styles.verified}>
                              <BadgeCheck size={14} aria-hidden />
                              Asistió
                            </span>
                          </div>
                          <Rating value={r.rating} compact />
                        </div>
                        {r.comment && <p>{r.comment}</p>}
                      </li>
                    ))}
                  </ul>
                )}
              </Disclosure>
            </div>
          </div>
        </article>

        <aside className={styles.buy} aria-label="Reservar">
          <div className={styles.buyCard}>
            {plan.promo_percent > 0 && <span className={styles.promo}>{plan.promo_label}</span>}
            <div className={styles.priceRow}>
              <span className={styles.price}>{price(plan.final_price)}</span>
              {plan.promo_percent > 0 && <span className={styles.was}>{price(plan.price)}</span>}
            </div>
            <p className={styles.priceNote}>Precio final por persona, pagas en el lugar</p>
            <ButtonLink to={`/plan/${plan.slug}/reservar`} block className={styles.cta}>
              Reservar
            </ButtonLink>
            <p className={styles.small}>+40 pts al asistir</p>
          </div>
        </aside>
      </div>
      <Link to="/explorar" className="sr-only">
        Ver más planes
      </Link>
    </main>
  );
}
