import { ArrowRight, Dices } from "lucide-react";
import { useState } from "react";
import { Link, useNavigate } from "react-router-dom";
import { usePlans } from "@/app/queries";
import { useSession } from "@/app/session";
import { firstName } from "@/domain/format";
import { BUDGET_OPTIONS, COMPANY_OPTIONS, WHEN_OPTIONS } from "@/domain/options";
import type { Budget, CompanyChoice, RecommendQuery, When } from "@/domain/types";
import { Button } from "@/ui/Button";
import { ChoiceGroup } from "@/ui/Choice";
import { MASCOT, propFor } from "@/ui/props3d";
import { Roulette } from "./Roulette";
import styles from "./TodayPage.module.css";

const KEY = "0desparche:respuestas";

function saved(): RecommendQuery {
  try {
    const raw = localStorage.getItem(KEY);
    if (raw) return JSON.parse(raw) as RecommendQuery;
  } catch {
    return { cuando: "semana", con: "parche", presupuesto: "60" };
  }
  return { cuando: "semana", con: "parche", presupuesto: "60" };
}

export function toSearch(q: RecommendQuery): string {
  return new URLSearchParams({ cuando: q.cuando, con: q.con, presupuesto: q.presupuesto }).toString();
}

export function TodayPage() {
  const navigate = useNavigate();
  const { user } = useSession();
  const [answers, setAnswers] = useState<RecommendQuery>(saved);
  const [roulette, setRoulette] = useState(false);
  const plans = usePlans();

  const update = <K extends keyof RecommendQuery>(key: K) => (value: RecommendQuery[K]) => setAnswers((a) => ({ ...a, [key]: value }));

  function go() {
    try {
      localStorage.setItem(KEY, JSON.stringify(answers));
    } catch {
      return navigate(`/resultados?${toSearch(answers)}`);
    }
    navigate(`/resultados?${toSearch(answers)}`);
  }

  const showcase = (plans.data ?? []).slice(0, 4);

  return (
    <main className={styles.main}>
      <section className={styles.hero} aria-labelledby="titulo-hoy">
        <div className={styles.heroInner}>
          <div className={styles.ask}>
            <p className={styles.kicker}>{user ? `Hola ${firstName(user.name)}, menos chat y más plan` : "Menos chat, más plan"}</p>
            <h1 id="titulo-hoy" className={styles.title}>
              ¿Qué hacemos <span className={styles.mark}>hoy</span>?
            </h1>
            <p className={styles.lead}>Responde 3 cosas y te damos planes en Bogotá listos para reservar, con precio final y reseñas reales.</p>

            <div className={styles.formWrap}>
              <img className={styles.peek} src={MASCOT} alt="" aria-hidden width={120} height={150} />
              <form
                className={styles.card}
                onSubmit={(e) => {
                  e.preventDefault();
                  go();
                }}
              >
                <ChoiceGroup<When> legend="¿Cuándo?" options={WHEN_OPTIONS} value={answers.cuando} onChange={update("cuando")} />
                <ChoiceGroup<CompanyChoice> legend="¿Con quién?" options={COMPANY_OPTIONS} value={answers.con} onChange={update("con")} />
                <ChoiceGroup<Budget> legend="¿Cuánto por persona?" options={BUDGET_OPTIONS} value={answers.presupuesto} onChange={update("presupuesto")} />
                <div className={styles.actions}>
                  <Button type="submit" icon={<ArrowRight size={20} aria-hidden />} className={styles.cta}>
                    Ver mis planes
                  </Button>
                  <Button type="button" variant="secondary" icon={<Dices size={20} aria-hidden />} onClick={() => setRoulette(true)}>
                    Que decida la ruleta
                  </Button>
                </div>
              </form>
            </div>
            <p className={styles.alt}>
              ¿Prefieres mirar todo? <Link to="/explorar">Explora los planes</Link>
            </p>
          </div>

          <aside className={styles.show} aria-label="Algunos planes">
            <span className={styles.beam} aria-hidden />
            <img className={styles.hero3d} src={MASCOT} alt="" aria-hidden />
            {showcase.map((plan, i) => (
              <Link key={plan.id} to={`/plan/${plan.slug}`} className={`${styles.orb} ${styles[`o${i}`]}`}>
                <img src={propFor(plan.slug, plan.category)} alt="" />
                <span>{plan.title}</span>
              </Link>
            ))}
          </aside>
        </div>
      </section>

      <section className={`page ${styles.how}`} aria-labelledby="como-funciona">
        <h2 id="como-funciona">Así de fácil</h2>
        <ol className={styles.steps}>
          <li>
            <strong>Cuéntanos tu plan</strong>
            <span>Cuándo, con quién y cuánto quieres gastar.</span>
          </li>
          <li>
            <strong>Elige entre pocos</strong>
            <span>De 3 a 5 opciones con precio final y reseñas verificadas.</span>
          </li>
          <li>
            <strong>Reserva y suma puntos</strong>
            <span>Muestra tu QR al llegar y gana puntos para tu próximo plan.</span>
          </li>
        </ol>
      </section>

      <Roulette open={roulette} answers={answers} onClose={() => setRoulette(false)} />
    </main>
  );
}
