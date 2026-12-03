import { ArrowLeft, Compass, SlidersHorizontal } from "lucide-react";
import { Link, useSearchParams } from "react-router-dom";
import { useRecommend } from "@/app/queries";
import { BUDGET_OPTIONS, COMPANY_OPTIONS, WHEN_OPTIONS, WHERE_OPTIONS } from "@/domain/options";
import type { Budget, CompanyChoice, RecommendQuery, When, Where } from "@/domain/types";
import { ButtonLink } from "@/ui/Button";
import { PlanCard } from "@/ui/PlanCard";
import { Empty, ErrorBox, Skeleton } from "@/ui/States";
import styles from "./ResultsPage.module.css";

function pick<T extends string>(value: string | null, allowed: { value: T }[], fallback: T): T {
  return allowed.some((o) => o.value === value) ? (value as T) : fallback;
}

export function ResultsPage() {
  const [params] = useSearchParams();
  const query: RecommendQuery = {
    cuando: pick<When>(params.get("cuando"), WHEN_OPTIONS, "semana"),
    con: pick<CompanyChoice>(params.get("con"), [...COMPANY_OPTIONS, { value: "cualquiera" }], "cualquiera"),
    presupuesto: pick<Budget>(params.get("presupuesto"), BUDGET_OPTIONS, "libre"),
    donde: pick<Where>(params.get("donde"), WHERE_OPTIONS, "cualquiera"),
  };
  const { data, isLoading, error, refetch } = useRecommend(query);
  const label = (list: { value: string; label: string }[], v: string) => list.find((o) => o.value === v)?.label ?? v;
  const count = data?.plans.length ?? 0;

  return (
    <main className="page">
      <Link to="/" className={styles.back}>
        <ArrowLeft size={18} aria-hidden />
        Cambiar respuestas
      </Link>
      <h1 className={styles.title}>{isLoading ? "Buscando tus planes" : count ? `${count} planes para ti` : "Nada por ahora"}</h1>
      <div className={styles.summary} aria-label="Lo que respondiste">
        <span>{label(WHEN_OPTIONS, query.cuando)}</span>
        <span>{query.con === "cualquiera" ? "Con quien sea" : label(COMPANY_OPTIONS, query.con)}</span>
        <span>{label(BUDGET_OPTIONS, query.presupuesto)}</span>
        {query.donde !== "cualquiera" && <span>{label(WHERE_OPTIONS, query.donde ?? "")}</span>}
        <Link to="/" className={styles.edit}>
          <SlidersHorizontal size={16} aria-hidden />
          Ajustar
        </Link>
      </div>
      {data?.note && <p className={styles.note}>{data.note}</p>}

      {isLoading && <Skeleton count={3} height={320} />}
      {error && <ErrorBox message={(error as Error).message} retry={() => refetch()} />}
      {data && count > 0 && (
        <ol className={styles.grid}>
          {data.plans.map((plan, i) => (
            <li key={plan.id}>
              <PlanCard plan={plan} rank={i + 1} />
            </li>
          ))}
        </ol>
      )}
      {data && count === 0 && (
        <Empty
          icon={<Compass size={36} />}
          title="No encontramos planes con esas respuestas"
          body="Prueba con otro día o con otro presupuesto. También puedes mirar todo el catálogo."
          action={<ButtonLink to="/explorar" variant="dark">Explorar todo</ButtonLink>}
        />
      )}
      {data && count > 0 && (
        <p className={styles.more}>
          ¿Ninguno te convence? <Link to="/">Cambia tus respuestas</Link> o <Link to="/explorar">mira todos los planes</Link>.
        </p>
      )}
    </main>
  );
}
