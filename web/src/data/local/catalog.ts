import seed from "@seed";
import type { Companion, Effort, PlanDetail } from "@/domain/types";

export interface Place {
  id: number;
  key: string;
  name: string;
  zone: string;
  address: string;
  lat: number;
  lng: number;
  commission_rate: number;
}

export interface Experience {
  id: number;
  slug: string;
  place: Place;
  title: string;
  tagline: string;
  description: string;
  category: string;
  vibe: string;
  effort: Effort;
  companions: Companion[];
  includes: string[];
  price: number;
  duration_min: number;
  capacity: number;
  min_people: number;
  max_people: number;
  times: string[];
  weekdays: number[];
  cover: string;
  promo_percent: number;
  promo_label: string;
}

export const SEED_REVIEWS = seed.reviews as [string, number, string, string][];

export const PLACES: Place[] = [];
export const EXPERIENCES: Experience[] = [];

seed.establishments.forEach((item, index) => {
  const place: Place = {
    id: index + 1,
    key: item.key,
    name: item.name,
    zone: item.zone,
    address: item.address,
    lat: item.lat,
    lng: item.lng,
    commission_rate: item.commission_rate,
  };
  PLACES.push(place);
  item.experiences.forEach((exp) => {
    EXPERIENCES.push({ ...exp, companions: exp.companions as Companion[], effort: exp.effort as Effort, id: EXPERIENCES.length + 1, place });
  });
});

export function finalPrice(exp: Experience): number {
  if (!exp.promo_percent) return exp.price;
  return Math.round((exp.price * (100 - exp.promo_percent)) / 100 / 100) * 100;
}

export type DetailBase = Omit<PlanDetail, "rating" | "review_count" | "reviews" | "cancel_hours">;
