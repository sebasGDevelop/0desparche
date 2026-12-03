import aerosol from "@/assets/3d/aerosol.webp";
import arbol from "@/assets/3d/arbol.webp";
import bici from "@/assets/3d/bici.webp";
import candado from "@/assets/3d/candado.webp";
import cerveza from "@/assets/3d/cerveza.webp";
import crispetas from "@/assets/3d/crispetas.webp";
import dados from "@/assets/3d/dados.webp";
import libro from "@/assets/3d/libro.webp";
import microfono from "@/assets/3d/microfono.webp";
import montana from "@/assets/3d/montana.webp";
import olla from "@/assets/3d/olla.webp";
import parce from "@/assets/3d/parce.webp";
import tapete from "@/assets/3d/tapete.webp";
import taza from "@/assets/3d/taza.webp";
import terrario from "@/assets/3d/terrario.webp";
import vasija from "@/assets/3d/vasija.webp";
import vinilo from "@/assets/3d/vinilo.webp";

export const MASCOT = parce;

const BY_SLUG: Record<string, string> = {
  "taller-ceramica-torno": vasija,
  "cata-cafe-origen": taza,
  "escape-room-archivo": candado,
  "escalada-principiantes": montana,
  "noche-juegos-mesa": dados,
  "recorrido-grafiti": aerosol,
  "clase-ajiaco-arepas": olla,
  "sendero-quebrada-la-vieja": arbol,
  "taller-encuadernacion": libro,
  "cine-terraza": crispetas,
  "clase-salsa": vinilo,
  "yoga-brunch": tapete,
  "cata-cervezas": cerveza,
  "taller-terrarios": terrario,
  "karaoke-cabina": microfono,
  "bici-leyendas": bici,
};

const BY_CATEGORY: Record<string, string> = {
  Talleres: vasija,
  "Cafés": taza,
  Comida: olla,
  Cultura: crispetas,
  Juegos: dados,
  "Aire libre": arbol,
  Deporte: montana,
  Baile: vinilo,
  Bienestar: tapete,
};

export function propFor(slug: string | undefined, category: string): string {
  return (slug && BY_SLUG[slug]) || BY_CATEGORY[category] || parce;
}
