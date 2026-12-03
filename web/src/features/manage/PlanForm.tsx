import { useState, type FormEvent } from "react";
import { ApiError } from "@/data";
import { CATEGORIES, COMPANY_OPTIONS, EFFORT_OPTIONS, VIBES } from "@/domain/options";
import type { Companion, Effort, ManagedPlan, PlanInput } from "@/domain/types";
import { Button } from "@/ui/Button";
import { ChoiceGroup } from "@/ui/Choice";
import { Field } from "@/ui/Field";
import { MultiChoice } from "./MultiChoice";
import styles from "./Manage.module.css";

const DAYS = ["Lun", "Mar", "Mié", "Jue", "Vie", "Sáb", "Dom"].map((label, value) => ({ value, label }));

const EMPTY: PlanInput = {
  title: "",
  tagline: "",
  description: "",
  category: "Talleres",
  vibe: "tranquilo",
  effort: "bajo",
  companions: ["pareja", "parche"],
  includes: [],
  price: 50000,
  duration_min: 120,
  capacity: 10,
  min_people: 1,
  max_people: 6,
  times: ["15:00"],
  weekdays: [4, 5, 6],
  promo_percent: 0,
  promo_label: "",
};

function pick(plan: ManagedPlan | null): PlanInput {
  if (!plan) return EMPTY;
  const { id, slug, status, place, zone, cover, ...input } = plan;
  void [id, slug, status, place, zone, cover];
  return input;
}

interface Props {
  plan: ManagedPlan | null;
  onSave: (input: PlanInput) => Promise<unknown>;
}

export function PlanForm({ plan, onSave }: Props) {
  const [form, setForm] = useState<PlanInput>(() => pick(plan));
  const [times, setTimes] = useState(form.times.join(", "));
  const [error, setError] = useState<string | null>(null);
  const [saving, setSaving] = useState(false);
  const set = <K extends keyof PlanInput>(key: K, value: PlanInput[K]) => setForm((f) => ({ ...f, [key]: value }));
  const num = (key: "price" | "duration_min" | "capacity" | "min_people" | "max_people" | "promo_percent") => ({
    type: "number",
    inputMode: "numeric" as const,
    value: String(form[key]),
    onChange: (e: React.ChangeEvent<HTMLInputElement>) => set(key, Number(e.target.value) || 0),
  });

  async function submit(e: FormEvent) {
    e.preventDefault();
    setSaving(true);
    setError(null);
    try {
      const list = times
        .split(/[,\s]+/)
        .map((t) => t.trim())
        .filter(Boolean)
        .map((t) => (t.length === 4 ? `0${t}` : t));
      await onSave({ ...form, times: list, tagline: form.tagline || form.title });
    } catch (err) {
      setError(err instanceof ApiError ? err.message : "No pudimos guardar el plan");
    } finally {
      setSaving(false);
    }
  }

  return (
    <form className={styles.form} onSubmit={submit} noValidate>
      <Field label="Nombre del plan" value={form.title} onChange={(e) => set("title", e.target.value)} required />
      <Field label="Frase corta" value={form.tagline} onChange={(e) => set("tagline", e.target.value)} />
      <ChoiceGroup<string> legend="Categoría" small options={CATEGORIES.map((c) => ({ value: c, label: c }))} value={form.category} onChange={(v) => set("category", v)} />
      <ChoiceGroup<string> legend="Ambiente" small options={VIBES} value={form.vibe} onChange={(v) => set("vibe", v)} />
      <ChoiceGroup<Effort> legend="Esfuerzo físico" small options={EFFORT_OPTIONS} value={form.effort} onChange={(v) => set("effort", v)} />
      <MultiChoice<Companion>
        legend="¿Con quién se disfruta?"
        options={COMPANY_OPTIONS.filter((o) => o.value !== "cualquiera") as { value: Companion; label: string }[]}
        value={form.companions}
        onChange={(v) => set("companions", v)}
      />
      <div className={styles.grid2}>
        <Field label="Precio por persona" {...num("price")} />
        <Field label="Duración en minutos" {...num("duration_min")} />
        <Field label="Cupos por horario" {...num("capacity")} />
        <Field label="Promo en %" {...num("promo_percent")} />
        <Field label="Mínimo de personas" {...num("min_people")} />
        <Field label="Máximo de personas" {...num("max_people")} />
      </div>
      {form.promo_percent > 0 && <Field label="Nombre de la promo" value={form.promo_label} onChange={(e) => set("promo_label", e.target.value)} />}
      <MultiChoice<number> legend="Días" options={DAYS} value={form.weekdays} onChange={(v) => set("weekdays", [...v].sort())} />
      <Field label="Horarios" value={times} onChange={(e) => setTimes(e.target.value)} placeholder="10:00, 15:00" />
      {error && (
        <p role="alert" className={styles.error}>
          {error}
        </p>
      )}
      <Button type="submit" block loading={saving}>
        {plan ? "Guardar cambios" : "Enviar a revisión"}
      </Button>
    </form>
  );
}
