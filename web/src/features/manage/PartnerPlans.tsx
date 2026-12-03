import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { Pencil, Plus } from "lucide-react";
import { useState } from "react";
import { useToast } from "@/app/toast";
import { api } from "@/data";
import { price } from "@/domain/format";
import type { ManagedPlan, PlanInput } from "@/domain/types";
import { Button } from "@/ui/Button";
import { Disclosure } from "@/ui/Disclosure";
import { Sheet } from "@/ui/Sheet";
import { Skeleton } from "@/ui/States";
import { PlanForm } from "./PlanForm";
import { StatusBadge } from "./StatusBadge";
import styles from "./Manage.module.css";

export function PartnerPlans() {
  const client = useQueryClient();
  const toast = useToast();
  const [editing, setEditing] = useState<ManagedPlan | "nuevo" | null>(null);
  const plans = useQuery({
    queryKey: ["mis-planes-aliado"],
    queryFn: api.myPlans,
  });
  const save = useMutation({
    mutationFn: ({ id, input }: { id: number | null; input: PlanInput }) =>
      api.savePlan(id, input),
    onSuccess: (plan, { id }) => {
      client.invalidateQueries();
      setEditing(null);
      toast.show(
        id === null ? `${plan.title} quedó en revisión` : "Cambios guardados",
      );
    },
  });
  const current = editing === "nuevo" ? null : editing;

  return (
    <Disclosure
      summary={
        <span className={styles.dHead}>
          Tus planes{" "}
          <span className={styles.count}>{plans.data?.length ?? 0}</span>
        </span>
      }
    >
      <Button
        small
        variant="secondary"
        icon={<Plus size={16} aria-hidden />}
        onClick={() => setEditing("nuevo")}
        className={styles.newBtn}
      >
        Nuevo plan
      </Button>
      {plans.isLoading && <Skeleton count={2} height={72} />}
      <ul className={styles.list}>
        {(plans.data ?? []).map((p) => (
          <li key={p.id} className={styles.row}>
            <div className={styles.rowMain}>
              <strong>{p.title}</strong>
              <span>
                {price(p.price)}, {p.capacity} cupos
                {p.promo_percent ? `, ${p.promo_percent} % menos` : ""}
              </span>
            </div>
            <StatusBadge status={p.status} />
            <Button
              small
              variant="dark"
              icon={<Pencil size={16} aria-hidden />}
              onClick={() => setEditing(p)}
              aria-label={`Editar ${p.title}`}
            >
              Editar
            </Button>
          </li>
        ))}
      </ul>
      <Sheet
        open={editing !== null}
        title={current ? "Editar plan" : "Nuevo plan"}
        onClose={() => setEditing(null)}
      >
        {editing !== null && (
          <PlanForm
            key={current?.id ?? "nuevo"}
            plan={current}
            onSave={(input) =>
              save.mutateAsync({ id: current?.id ?? null, input })
            }
          />
        )}
      </Sheet>
    </Disclosure>
  );
}
