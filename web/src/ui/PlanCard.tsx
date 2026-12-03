import { Clock, MapPin } from "lucide-react";
import { Link } from "react-router-dom";
import { duration, price } from "@/domain/format";
import type { PlanCard as Plan } from "@/domain/types";
import { Cover } from "./Cover";
import { FavoriteButton } from "./FavoriteButton";
import { Rating } from "./Rating";
import styles from "./PlanCard.module.css";

interface Props {
  plan: Plan;
  wide?: boolean;
  rank?: number;
}

export function PlanCard({ plan, wide, rank }: Props) {
  return (
    <article className={[styles.card, wide && styles.wide].filter(Boolean).join(" ")}>
      <Cover cover={plan.cover} category={plan.category} slug={plan.slug} photo={plan.photo} className={styles.cover} pop={!wide} />
      <div className={styles.badges}>
        {rank === 1 && <span className={`${styles.badge} ${styles.promo}`}>Tu mejor match</span>}
        {!wide && <span className={styles.badge}>{plan.category}</span>}
        {plan.promo_percent > 0 && rank !== 1 && <span className={`${styles.badge} ${styles.promo}`}>-{plan.promo_percent} %</span>}
      </div>
      <div className={styles.body}>
        <div className={styles.top}>
          <Link to={`/plan/${plan.slug}`} className={styles.title} style={{ textDecoration: "none" }}>
            <span style={{ position: "absolute", inset: 0 }} aria-hidden />
            {plan.title}
          </Link>
        </div>
        <p className={styles.tagline}>{plan.tagline}</p>
        <div className={styles.meta}>
          <span className={styles.price}>
            {plan.promo_percent > 0 && <span className={styles.was}>{price(plan.price)}</span>}
            {price(plan.final_price)}
          </span>
          <Rating value={plan.rating} count={plan.review_count} compact />
          <span>
            <MapPin size={14} aria-hidden />
            {plan.zone}
          </span>
          <span>
            <Clock size={14} aria-hidden />
            {duration(plan.duration_min)}
          </span>
        </div>
      </div>
      <FavoriteButton planId={plan.id} title={plan.title} className={styles.fav} />
    </article>
  );
}
