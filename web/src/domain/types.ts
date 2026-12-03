export type Companion = "solo" | "pareja" | "parche" | "familia";
export type When = "hoy" | "finde" | "semana";
export type Budget = "30" | "60" | "100" | "libre";
export type CompanyChoice = Companion | "cualquiera";
export type Where = "cualquiera" | "chapinero" | "teusaquillo" | "centro" | "usaquen";
export type Effort = "bajo" | "medio" | "alto";

export interface PlanCard {
  id: number;
  slug: string;
  title: string;
  tagline: string;
  category: string;
  vibe: string;
  effort: Effort;
  companions: Companion[];
  price: number;
  final_price: number;
  promo_percent: number;
  promo_label: string;
  duration_min: number;
  zone: string;
  place: string;
  lat: number;
  lng: number;
  cover: string;
  photo: string;
  rating: number;
  review_count: number;
}

export interface Review {
  id: number;
  author: string;
  rating: number;
  comment: string;
  created_at: string;
  verified: boolean;
}

export interface PlanDetail extends PlanCard {
  description: string;
  includes: string[];
  address: string;
  times: string[];
  weekdays: number[];
  min_people: number;
  max_people: number;
  photo_credit: string;
  cancel_hours: number;
  reviews: Review[];
}

export interface Slot {
  time: string;
  spots: number;
}

export interface Availability {
  day: string;
  open: boolean;
  slots: Slot[];
}

export interface Recommendation {
  plans: PlanCard[];
  relaxed: boolean;
  note: string;
}

export interface RecommendQuery {
  cuando: When;
  con: CompanyChoice;
  presupuesto: Budget;
  donde?: Where;
}

export interface User {
  id: number;
  name: string;
  email: string;
  phone: string;
  role: "user" | "partner" | "admin";
  points: number;
  no_shows?: number;
  referral_code: string;
  establishment_id: number | null;
}

export interface Session {
  token: string;
  user: User;
}

export interface RegisterInput {
  name: string;
  email: string;
  phone: string;
  password: string;
  consent: boolean;
  referral?: string | null;
}

export interface LoginInput {
  email: string;
  password: string;
}

export type BookingStatus = "confirmada" | "asistida" | "cancelada" | "no_asistio";

export interface Booking {
  id: number;
  code: string;
  day: string;
  time: string;
  people: number;
  unit_price: number;
  total: number;
  status: BookingStatus;
  can_cancel: boolean;
  can_review: boolean;
  experience: PlanCard;
}

export interface BookingInput {
  experience_id: number;
  day: string;
  time: string;
  people: number;
  coupon?: string | null;
}

export interface ReviewInput {
  rating: number;
  comment: string;
}

export interface Reward {
  key: string;
  title: string;
  points: number;
  percent: number;
}

export interface Coupon {
  code: string;
  title: string;
  percent: number;
  used: boolean;
}

export interface Rewards {
  points: number;
  catalog: Reward[];
  coupons: Coupon[];
}

export interface PartnerBooking {
  code: string;
  guest: string;
  experience: string;
  day: string;
  time: string;
  people: number;
  total: number;
  status: BookingStatus;
}

export interface PartnerSummary {
  establishment: string;
  zone: string;
  commission_rate: number;
  visits: number;
  guests: number;
  revenue: number;
  commission_pending: number;
  commission_paid: number;
  today: PartnerBooking[];
  upcoming: PartnerBooking[];
  recent: PartnerBooking[];
}

export interface CheckinResult {
  code: string;
  guest: string;
  people: number;
  experience: string;
  points: number;
  commission: number;
}

export type PlanStatus = "publicado" | "pendiente" | "oculto";

export interface PlanInput {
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
  promo_percent: number;
  promo_label: string;
}

export interface ManagedPlan extends PlanInput {
  id: number;
  slug: string;
  status: PlanStatus;
  place: string;
  zone: string;
  cover: string;
}
