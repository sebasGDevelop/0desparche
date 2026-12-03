import { List, LocateFixed, Map as MapIcon, Search, SlidersHorizontal, X } from "lucide-react";
import { lazy, Suspense, useMemo, useState } from "react";
import { useSearchParams } from "react-router-dom";
import { usePlans } from "@/app/queries";
import { CATEGORIES, EFFORT_OPTIONS, PRICE_FILTERS, VIBES } from "@/domain/options";
import { Button } from "@/ui/Button";
import { ChoiceGroup } from "@/ui/Choice";
import { PlanCard } from "@/ui/PlanCard";
import { Empty, ErrorBox, Skeleton } from "@/ui/States";
import styles from "./ExplorePage.module.css";

const PlansMap = lazy(() => import("./PlansMap"));

const CLIMATE = [
  { value: "techo", label: "Bajo techo" },
  { value: "aire", label: "Al aire libre" },
];

function distance(a: { lat: number; lng: number }, b: { lat: number; lng: number }) {
  const rad = Math.PI / 180;
  const x = (b.lng - a.lng) * rad * Math.cos(((a.lat + b.lat) / 2) * rad);
  const y = (b.lat - a.lat) * rad;
  return Math.sqrt(x * x + y * y) * 6371;
}

function normalize(text: string) {
  return text.toLowerCase().normalize("NFD").replace(/[̀-ͯ]/g, "");
}

export function ExplorePage() {
  const { data, isLoading, error, refetch } = usePlans();
  const [params, setParams] = useSearchParams();
  const [more, setMore] = useState(false);
  const q = params.get("q") ?? "";
  const category = params.get("categoria");
  const zone = params.get("zona");
  const maxPrice = params.get("precio") ? Number(params.get("precio")) : null;
  const vibe = params.get("ambiente");
  const effort = params.get("esfuerzo");
  const climate = params.get("clima");
  const [here, setHere] = useState<{ lat: number; lng: number } | null>(null);
  const [locating, setLocating] = useState(false);

  function nearMe() {
    if (here) return setHere(null);
    if (!navigator.geolocation) return;
    setLocating(true);
    navigator.geolocation.getCurrentPosition(
      (pos) => {
        setHere({ lat: pos.coords.latitude, lng: pos.coords.longitude });
        setLocating(false);
      },
      () => setLocating(false),
      { timeout: 8000, maximumAge: 300000 },
    );
  }
  const view = params.get("vista") === "mapa" ? "mapa" : "lista";

  const set = (key: string, value: string | null) => {
    const next = new URLSearchParams(params);
    if (value === null || value === "" || next.get(key) === value) next.delete(key);
    else next.set(key, value);
    setParams(next, { replace: true });
  };

  const zones = useMemo(() => [...new Set((data ?? []).map((p) => p.zone))].sort(), [data]);

  const filtered = useMemo(() => {
    const text = normalize(q.trim());
    const list = (data ?? []).filter((p) => {
      if (category && p.category !== category) return false;
      if (zone && p.zone !== zone) return false;
      if (maxPrice && p.final_price > maxPrice) return false;
      if (vibe && p.vibe !== vibe) return false;
      if (effort && p.effort !== effort) return false;
      if (climate && (p.category === "Aire libre") !== (climate === "aire")) return false;
      if (text && !normalize(`${p.title} ${p.tagline} ${p.category} ${p.zone} ${p.place}`).includes(text)) return false;
      return true;
    });
    return here ? [...list].sort((a, b) => distance(here, a) - distance(here, b)) : list;
  }, [data, q, category, zone, maxPrice, vibe, effort, climate, here]);

  const active = [category, zone, maxPrice, vibe, effort, climate].filter(Boolean).length;

  return (
    <main className="page">
      <h1 className={styles.title}>Explora Bogotá</h1>

      <div className={styles.searchRow}>
        <label className={styles.search}>
          <Search size={20} aria-hidden />
          <span className="sr-only">Buscar planes</span>
          <input type="search" placeholder="Café, cerámica, Chapinero..." value={q} onChange={(e) => set("q", e.target.value)} />
          {q && (
            <button onClick={() => set("q", null)} aria-label="Borrar búsqueda" className={styles.clearQ}>
              <X size={18} aria-hidden />
            </button>
          )}
        </label>
        <div className={styles.toggle} role="group" aria-label="Cómo ver los planes">
          <button aria-pressed={view === "lista"} onClick={() => set("vista", null)}>
            <List size={18} aria-hidden />
            Lista
          </button>
          <button aria-pressed={view === "mapa"} onClick={() => set("vista", "mapa")}>
            <MapIcon size={18} aria-hidden />
            Mapa
          </button>
        </div>
      </div>

      <ChoiceGroup<string>
        legend="Categoría"
        hideLegend
        scroll
        small
        allowClear
        options={CATEGORIES.map((c) => ({ value: c, label: c }))}
        value={category}
        onChange={(v) => set("categoria", v)}
      />

      <div className={styles.filterBar}>
        <Button variant="secondary" small icon={<SlidersHorizontal size={16} aria-hidden />} onClick={() => setMore((m) => !m)} aria-expanded={more}>
          Más filtros{active ? ` (${active})` : ""}
        </Button>
        <Button variant={here ? "dark" : "secondary"} small icon={<LocateFixed size={16} aria-hidden />} onClick={nearMe} loading={locating} aria-pressed={!!here}>
          Cerca de mí
        </Button>
        <span className={styles.count} aria-live="polite">
          {isLoading ? "Cargando" : `${filtered.length} ${filtered.length === 1 ? "plan" : "planes"}`}
        </span>
        {(active > 0 || q) && (
          <button className={styles.reset} onClick={() => setParams(view === "mapa" ? { vista: "mapa" } : {}, { replace: true })}>
            Limpiar todo
          </button>
        )}
      </div>

      {more && (
        <div className={styles.more}>
          <ChoiceGroup<number> legend="Precio por persona" small allowClear options={PRICE_FILTERS} value={maxPrice} onChange={(v) => set("precio", String(v))} />
          <ChoiceGroup<string> legend="Ambiente" small allowClear options={VIBES} value={vibe} onChange={(v) => set("ambiente", v)} />
          <ChoiceGroup<string> legend="Clima" small allowClear options={CLIMATE} value={climate} onChange={(v) => set("clima", v)} />
          <ChoiceGroup<string> legend="Esfuerzo físico" small allowClear options={EFFORT_OPTIONS} value={effort} onChange={(v) => set("esfuerzo", v)} />
          <ChoiceGroup<string> legend="Zona" small allowClear options={zones.map((z) => ({ value: z, label: z }))} value={zone} onChange={(v) => set("zona", v)} />
        </div>
      )}

      {isLoading && <Skeleton count={6} height={300} />}
      {error && <ErrorBox message={(error as Error).message} retry={() => refetch()} />}
      {data && filtered.length === 0 && (
        <Empty
          icon={<Search size={32} />}
          title="Ningún plan con esos filtros"
          body="Quita algún filtro o busca con otra palabra."
          action={
            <Button variant="dark" small onClick={() => setParams({}, { replace: true })}>
              Limpiar filtros
            </Button>
          }
        />
      )}
      {data && filtered.length > 0 && view === "lista" && (
        <ul className={styles.grid}>
          {filtered.map((plan) => (
            <li key={plan.id}>
              <PlanCard plan={plan} />
            </li>
          ))}
        </ul>
      )}
      {data && filtered.length > 0 && view === "mapa" && (
        <Suspense fallback={<Skeleton count={1} height={480} />}>
          <PlansMap plans={filtered} />
        </Suspense>
      )}
    </main>
  );
}
