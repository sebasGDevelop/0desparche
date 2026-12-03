import type {
  Availability,
  Booking,
  BookingInput,
  CheckinResult,
  LoginInput,
  ManagedPlan,
  PartnerBooking,
  PartnerSummary,
  PlanCard,
  PlanDetail,
  PlanInput,
  PlanStatus,
  Recommendation,
  RecommendQuery,
  RegisterInput,
  ReviewInput,
  Rewards,
  Session,
  User,
} from "@/domain/types";

export class ApiError extends Error {
  constructor(
    message: string,
    public status: number,
  ) {
    super(message);
  }
}

export interface Api {
  mode: "nube" | "local";
  plans(): Promise<PlanCard[]>;
  recommend(query: RecommendQuery): Promise<Recommendation>;
  plan(slug: string): Promise<PlanDetail>;
  availability(slug: string, day: string): Promise<Availability>;
  register(input: RegisterInput): Promise<Session>;
  login(input: LoginInput): Promise<Session>;
  me(): Promise<User>;
  book(input: BookingInput): Promise<Booking>;
  bookings(): Promise<Booking[]>;
  booking(code: string): Promise<Booking>;
  cancel(code: string): Promise<Booking>;
  review(code: string, input: ReviewInput): Promise<Booking>;
  favorites(): Promise<number[]>;
  setFavorite(id: number, on: boolean): Promise<number[]>;
  rewards(): Promise<Rewards>;
  redeem(key: string): Promise<Rewards>;
  exportData(): Promise<unknown>;
  erase(): Promise<void>;
  partnerSummary(): Promise<PartnerSummary>;
  checkin(code: string): Promise<CheckinResult>;
  noShow(code: string): Promise<PartnerBooking>;
  myPlans(): Promise<ManagedPlan[]>;
  savePlan(id: number | null, input: PlanInput): Promise<ManagedPlan>;
  adminPlans(): Promise<ManagedPlan[]>;
  setPlanStatus(id: number, status: PlanStatus): Promise<ManagedPlan>;
  track(kind: string, data?: Record<string, unknown>): Promise<void>;
}

let token: string | null = null;

export function setToken(value: string | null) {
  token = value;
}

export function getToken(): string | null {
  return token;
}
