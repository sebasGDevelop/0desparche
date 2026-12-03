import { Activity, ArrowLeft, BadgeCheck, Columns2, CalendarCheck, Check, Clock, MapPin, Share2, Users } from "lucide-react";
import { useEffect } from "react";
import { Link, useNavigate, useParams } from "react-router-dom";
import { usePlan } from "@/app/queries";
import { useToast } from "@/app/toast";
import { api } from "@/data";
import { duration, price } from "@/domain/format";
import { EFFORT_LABEL } from "@/domain/options";
import { COMPANION_LABEL } from "@/domain/options";
import { ButtonLink } from "@/ui/Button";
import { Cover } from "@/ui/Cover";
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

          <div className={styles.tags}>
            <span>{plan.category}</span>
            {plan.companions.map((c) => (
              <span key={c}>{COMPANION_LABEL[c]}</span>
            ))}
          </div>

          <h1 className={styles.title}>{plan.title}</h1>
          <p className={styles.where}>
            <MapPin size={18} aria-hidden />
            {plan.place} en {plan.zone}
          </p>
          <a href="#resenas" className={styles.ratingLink}>
            <Rating value={plan.rating} count={plan.review_count} />
            <span>Ver reseñas</span>
          </a>
          <p className={styles.tagline}>{plan.tagline}</p>
          <Link to={`/comparar/${plan.slug}`} className={styles.compare}>
            <Columns2 size={18} aria-hidden />
            Comparar con otro plan
          </Link>

          <dl className={styles.facts}>
            <div>
              <dt>
                <Clock size={18} aria-hidden />
                Duración
              </dt>
              <dd>{duration(plan.duration_min)}</dd>
            </div>
            <div>
              <dt>
                <Activity size={18} aria-hidden />
                Esfuerzo
              </dt>
              <dd>{EFFORT_LABEL[plan.effort] ?? "Suave"}</dd>
            </div>
            <div>
              <dt>
                <Users size={18} aria-hidden />
                Grupo
              </dt>
              <dd>
                De {plan.min_people} a {plan.max_people} personas
              </dd>
            </div>
            <div>
              <dt>
                <CalendarCheck size={18} aria-hidden />
                Días
              </dt>
              <dd>{daysLabel(plan.weekdays)}</dd>
            </div>
            <div>
              <dt>
                <BadgeCheck size={18} aria-hidden />
                Cancelación
              </dt>
              <dd>Gratis hasta {plan.cancel_hours} h antes</dd>
            </div>
          </dl>

          <section className={styles.section}>
            <h2>Qué incluye</h2>
            <ul className={styles.includes}>
              {plan.includes.map((item) => (
                <li key={item}>
                  <Check size={18} aria-hidden />
                  {item}
                </li>
              ))}
            </ul>
          </section>

          <section className={styles.section}>
            <h2>Sobre el plan</h2>
            <p className={styles.description}>{plan.description}</p>
            <a className={styles.mapLink} href={`https://www.google.com/maps/search/?api=1&query=${plan.lat},${plan.lng}`} target="_blank" rel="noreferrer">
              <MapPin size={18} aria-hidden />
              {plan.address}, {plan.zone}
            </a>
          </section>

          <section className={styles.section} id="resenas">
            <h2>Reseñas verificadas</h2>
            {plan.reviews.length === 0 ? (
              <p style={{ marginTop: 12 }}>Todavía no hay reseñas. ¡Sé la primera persona en contarlo!</p>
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
                          Asistió al plan
                        </span>
                      </div>
                      <Rating value={r.rating} compact />
                    </div>
                    {r.comment && <p>{r.comment}</p>}
                  </li>
                ))}
              </ul>
            )}
          </section>
        </article>

        <aside className={styles.buy} aria-label="Reservar">
          <div className={styles.buyCard}>
            {plan.promo_percent > 0 && <span className={styles.promo}>{plan.promo_label}</span>}
            <div className={styles.priceRow}>
              <span className={styles.price}>{price(plan.final_price)}</span>
              {plan.promo_percent > 0 && <span className={styles.was}>{price(plan.price)}</span>}
            </div>
            <p className={styles.priceNote}>Precio final por persona. Pagas en el lugar, sin cobros extra.</p>
            <ButtonLink to={`/plan/${plan.slug}/reservar`} block className={styles.cta}>
              Reservar
            </ButtonLink>
            <p className={styles.small}>Ganas 40 puntos al asistir</p>
          </div>
        </aside>
      </div>
      <Link to="/explorar" className="sr-only">
        Ver más planes
      </Link>
    </main>
  );
}
