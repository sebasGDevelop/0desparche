import { Dices, RotateCcw } from "lucide-react";
import { useEffect, useRef, useState } from "react";
import { useRecommend } from "@/app/queries";
import { api } from "@/data";
import { price } from "@/domain/format";
import type { PlanCard, RecommendQuery } from "@/domain/types";
import { Button, ButtonLink } from "@/ui/Button";
import { Cover } from "@/ui/Cover";
import { Sheet } from "@/ui/Sheet";
import styles from "./Roulette.module.css";

interface Props {
  open: boolean;
  answers: RecommendQuery;
  onClose: () => void;
}

export function Roulette({ open, answers, onClose }: Props) {
  const { data } = useRecommend(answers);
  const pool = data?.plans ?? [];
  const [current, setCurrent] = useState<PlanCard | null>(null);
  const [spinning, setSpinning] = useState(false);
  const timer = useRef<number>();

  function spin() {
    if (!pool.length) return;
    setSpinning(true);
    let ticks = 0;
    const total = 14 + Math.floor(Math.random() * pool.length);
    const step = () => {
      ticks += 1;
      setCurrent(pool[ticks % pool.length]);
      if (ticks >= total) {
        setSpinning(false);
        api.track("ruleta", { plan: pool[ticks % pool.length].slug });
        return;
      }
      timer.current = window.setTimeout(step, 60 + ticks * 12);
    };
    step();
  }

  useEffect(() => {
    if (open && pool.length && !current) spin();
    if (!open) {
      window.clearTimeout(timer.current);
      setCurrent(null);
      setSpinning(false);
    }
  }, [open, pool.length]);

  return (
    <Sheet open={open} title="La Ruleta del Desparche" onClose={onClose}>
      <p className="muted">Gira entre los planes que van con lo que respondiste.</p>
      <div className={styles.stage} aria-live="polite">
        {current ? (
          <div className={`${styles.result} ${spinning ? styles.spinning : styles.landed}`}>
            <Cover cover={current.cover} category={current.category} slug={current.slug} className={styles.cover} />
            <div>
              <h3>{current.title}</h3>
              <p className="muted">
                {current.zone} con precio final de {price(current.final_price)}
              </p>
            </div>
          </div>
        ) : (
          <div className={styles.placeholder}>
            <Dices size={40} aria-hidden />
          </div>
        )}
      </div>
      <div style={{ display: "flex", gap: 10, flexWrap: "wrap" }}>
        {current && !spinning && (
          <ButtonLink to={`/plan/${current.slug}`} className={styles.go}>
            Ver este plan
          </ButtonLink>
        )}
        <Button variant="secondary" onClick={spin} disabled={spinning || !pool.length} icon={<RotateCcw size={18} aria-hidden />} style={{ flex: "1 1 160px" }}>
          Girar otra vez
        </Button>
      </div>
    </Sheet>
  );
}
