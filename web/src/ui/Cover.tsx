import { Brush, Coffee, Dices, Flower2, Landmark, Mountain, Music, Trees, UtensilsCrossed, type LucideIcon } from "lucide-react";
import type { CSSProperties } from "react";
import styles from "./Cover.module.css";

const PALETTE: Record<string, [string, string]> = {
  terracota: ["#e8835f", "#fff1e8"],
  cafe: ["#6b4a3a", "#f6dcc3"],
  noche: ["#1e242b", "#ffd166"],
  bosque: ["#2f5d50", "#d4ecdb"],
  rojo: ["#e61919", "#ffd166"],
  mural: ["#6d45c9", "#ffd166"],
  amarillo: ["#ffd166", "#1e242b"],
  crema: ["#f3e9dc", "#e61919"],
  verde: ["#5f8f5c", "#f2f7e8"],
  grafito: ["#39424e", "#ffd166"],
};

const ICONS: Record<string, LucideIcon> = {
  Talleres: Brush,
  "Cafés": Coffee,
  Comida: UtensilsCrossed,
  Cultura: Landmark,
  Juegos: Dices,
  "Aire libre": Trees,
  Deporte: Mountain,
  Baile: Music,
  Bienestar: Flower2,
};

interface Props {
  cover: string;
  category: string;
  photo?: string;
  className?: string;
  alt?: string;
}

export function Cover({ cover, category, photo, className, alt = "" }: Props) {
  const [bg, fg] = PALETTE[cover] ?? PALETTE.grafito;
  const Icon = ICONS[category] ?? Landmark;
  const style = { "--bg-c": bg, "--fg-c": fg } as CSSProperties;
  return (
    <div className={[styles.cover, className].filter(Boolean).join(" ")} style={style} role={photo ? undefined : "presentation"}>
      {photo ? (
        <img className={styles.photo} src={photo} alt={alt} loading="lazy" />
      ) : (
        <>
          <span className={styles.disc} />
          <span className={styles.bar} />
          <Icon className={styles.icon} strokeWidth={1.6} aria-hidden />
        </>
      )}
    </div>
  );
}

export function coverColors(cover: string): [string, string] {
  return PALETTE[cover] ?? PALETTE.grafito;
}
