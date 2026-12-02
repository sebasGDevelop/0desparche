import type { Budget, CompanyChoice, When } from "./types";

export const WHEN_OPTIONS: { value: When; label: string }[] = [
  { value: "hoy", label: "Hoy" },
  { value: "finde", label: "Este finde" },
  { value: "semana", label: "Esta semana" },
];

export const COMPANY_OPTIONS: { value: CompanyChoice; label: string }[] = [
  { value: "solo", label: "Solo" },
  { value: "pareja", label: "En pareja" },
  { value: "parche", label: "Con el parche" },
  { value: "familia", label: "En familia" },
];

export const BUDGET_OPTIONS: { value: Budget; label: string }[] = [
  { value: "30", label: "Hasta $30 mil" },
  { value: "60", label: "Hasta $60 mil" },
  { value: "100", label: "Hasta $100 mil" },
  { value: "libre", label: "Lo que sea" },
];

export const CATEGORIES = ["Talleres", "Cafés", "Comida", "Cultura", "Juegos", "Aire libre", "Deporte", "Baile", "Bienestar"];

export const VIBES = [
  { value: "tranquilo", label: "Tranqui" },
  { value: "vibrante", label: "Con energía" },
  { value: "romántico", label: "Romántico" },
  { value: "cultural", label: "Cultural" },
  { value: "familiar", label: "Familiar" },
];

export const PRICE_FILTERS = [
  { value: 30000, label: "Hasta $30 mil" },
  { value: 60000, label: "Hasta $60 mil" },
  { value: 100000, label: "Hasta $100 mil" },
];

export const COMPANION_LABEL: Record<string, string> = {
  solo: "Solo",
  pareja: "Pareja",
  parche: "Parche",
  familia: "Familia",
};
