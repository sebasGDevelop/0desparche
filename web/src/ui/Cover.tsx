import type { CSSProperties } from "react";
import { propFor } from "./props3d";
import styles from "./Cover.module.css";

const PALETTE: Record<string, [string, string]> = {
  terracota: ["#f08a62", "#ffe2d2"],
  cafe: ["#7a5240", "#f6dcc3"],
  noche: ["#1e242b", "#ffd166"],
  bosque: ["#2f5d50", "#c9f0d6"],
  rojo: ["#e61919", "#ffd166"],
  mural: ["#5b37b8", "#ffd166"],
  amarillo: ["#ffd166", "#fff7e0"],
  crema: ["#f1e4d3", "#ffffff"],
  verde: ["#5f8f5c", "#e6f7d9"],
  grafito: ["#39424e", "#ffd166"],
};

interface Props {
  cover: string;
  category: string;
  slug?: string;
  photo?: string;
  className?: string;
  alt?: string;
  pop?: boolean;
}

export function Cover({ cover, category, slug, photo, className, alt = "", pop }: Props) {
  const [bg, glow] = PALETTE[cover] ?? PALETTE.grafito;
  const style = { "--bg-c": bg, "--glow-c": glow } as CSSProperties;
  return (
    <div className={[styles.cover, pop && styles.pop, className].filter(Boolean).join(" ")} style={style} role={photo ? undefined : "presentation"}>
      {photo ? (
        <img className={styles.photo} src={photo} alt={alt} loading="lazy" />
      ) : (
        <>
          <span className={styles.stage} aria-hidden />
          <span className={styles.floor} aria-hidden />
          <img className={styles.prop} src={propFor(slug, category)} alt="" loading="lazy" decoding="async" draggable={false} />
        </>
      )}
    </div>
  );
}

export function coverColors(cover: string): [string, string] {
  return PALETTE[cover] ?? PALETTE.grafito;
}
