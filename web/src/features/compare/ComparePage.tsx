import { ArrowLeft, Repeat } from "lucide-react";
import { Link, useNavigate, useParams } from "react-router-dom";
import { usePlan, usePlans } from "@/app/queries";
import { duration, price } from "@/domain/format";
import { EFFORT_LABEL, VIBES } from "@/domain/options";
import type { PlanDetail } from "@/domain/types";
import { ButtonLink } from "@/ui/Button";
import { Rating } from "@/ui/Rating";
import { ErrorBox, Skeleton } from "@/ui/States";
import { propFor } from "@/ui/props3d";
import styles from "./ComparePage.module.css";

const DAYS = ["Lun", "Mar", "Mié", "Jue", "Vie", "Sáb", "Dom"];

function days(list: number[]) {
  return list.length === 7 ? "Todos los días" : list.map((d) => DAYS[d]).join(", ");
}

type Row = { label: string; show: (p: PlanDetail) => React.ReactNode; best?: (a: PlanDetail, b: PlanDetail) => 0 | 1 | null };

const ROWS: Row[] = [
  { label: "Precio por persona", show: (p) => price(p.final_price), best: (a, b) => (a.final_price === b.final_price ? null : a.final_price < b.final_price ? 0 : 1) },
  { label: "Calificación", show: (p) => <Rating value={p.rating} count={p.review_count} />, best: (a, b) => (a.rating === b.rating ? null : a.rating > b.rating ? 0 : 1) },
  { label: "Duración", show: (p) => duration(p.duration_min) },
  { label: "Esfuerzo", show: (p) => EFFORT_LABEL[p.effort] ?? "Suave" },
  { label: "Zona", show: (p) => p.zone },
  { label: "Grupo", show: (p) => `De ${p.min_people} a ${p.max_people}` },
  { label: "Días", show: (p) => days(p.weekdays) },
  { label: "Ambiente", show: (p) => VIBES.find((v) => v.value === p.vibe)?.label ?? p.vibe },
];

function Picker({ a }: { a: string }) {
  const { data, isLoading } = usePlans();
  const first = data?.find((p) => p.slug === a);
  return (
    <>
      <h1 className={styles.title}>¿Con cuál lo comparas?</h1>
      {first && <p className="muted">{first.title} contra</p>}
      {isLoading && <Skeleton count={4} height={64} />}
      <ul className={styles.picker}>
        {(data ?? [])
          .filter((p) => p.slug !== a)
          .map((p) => (
            <li key={p.id}>
              <Link to={`/comparar/${a}/${p.slug}`} replace>
                <img src={propFor(p.slug, p.category)} alt="" width={48} height={48} />
                <span>
                  <strong>{p.title}</strong>
                  {price(p.final_price)}, {p.zone}
                </span>
              </Link>
            </li>
          ))}
      </ul>
    </>
  );
}

export function ComparePage() {
  const { a = "", b } = useParams();
  const navigate = useNavigate();
  const left = usePlan(a);
  const right = usePlan(b ?? a);
  const ready = b && left.data && right.data;

  return (
    <main className="page">
      <button className={styles.back} onClick={() => (window.history.length > 1 ? navigate(-1) : navigate("/explorar"))}>
        <ArrowLeft size={18} aria-hidden />
        Volver
      </button>
      {!b && <Picker a={a} />}
      {b && (left.isLoading || right.isLoading) && <Skeleton count={1} height={420} />}
      {b && (left.error || right.error) && <ErrorBox message="No pudimos cargar uno de los planes" retry={() => (left.refetch(), right.refetch())} />}
      {ready && (
        <>
          <h1 className="sr-only">
            {left.data.title} contra {right.data.title}
          </h1>
          <table className={styles.table}>
            <thead>
              <tr>
                <td />
                {[left.data, right.data].map((p) => (
                  <th key={p.id} scope="col">
                    <img src={propFor(p.slug, p.category)} alt="" />
                    <Link to={`/plan/${p.slug}`}>{p.title}</Link>
                  </th>
                ))}
              </tr>
            </thead>
            <tbody>
              {ROWS.map((row) => {
                const win = row.best?.(left.data, right.data) ?? null;
                return (
                  <tr key={row.label}>
                    <th scope="row">{row.label}</th>
                    {[left.data, right.data].map((p, i) => (
                      <td key={p.id} className={win === i ? styles.win : undefined}>
                        {row.show(p)}
                        {win === i && <span className="sr-only"> mejor opción</span>}
                      </td>
                    ))}
                  </tr>
                );
              })}
            </tbody>
          </table>
          <div className={styles.actions}>
            {[left.data, right.data].map((p) => (
              <ButtonLink key={p.id} to={`/plan/${p.slug}/reservar`} block>
                Reservar {p.title}
              </ButtonLink>
            ))}
          </div>
          <Link to={`/comparar/${a}`} replace className={styles.swap}>
            <Repeat size={16} aria-hidden /> Cambiar el segundo plan
          </Link>
        </>
      )}
    </main>
  );
}
