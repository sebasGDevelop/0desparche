import { addDays, bogotaNow, startsInHours, today, weekday } from "@/domain/clock";
import type {
  Availability,
  Booking,
  BookingInput,
  BookingStatus,
  CheckinResult,
  PartnerBooking,
  PartnerSummary,
  PlanCard,
  ManagedPlan,
  PlanDetail,
  PlanInput,
  PlanStatus,
  Recommendation,
  RecommendQuery,
  RegisterInput,
  Rewards,
  Session,
  User,
} from "@/domain/types";
import { ApiError, getToken, type Api } from "../api";
import { EXPERIENCES, PLACES, SEED_REVIEWS, finalPrice, type Experience } from "./catalog";

interface LUser extends User {
  password: string;
  consent_at: string;
  deleted?: boolean;
}

interface LBooking {
  id: number;
  code: string;
  user_id: number;
  experience_id: number;
  day: string;
  time: string;
  people: number;
  unit_price: number;
  total: number;
  status: BookingStatus;
}

interface LReview {
  id: number;
  user_id: number;
  experience_id: number;
  booking_id: number | null;
  rating: number;
  comment: string;
  author: string;
  created_at: string;
}

interface LCoupon {
  code: string;
  user_id: number;
  reward: string;
  title: string;
  percent: number;
  used: boolean;
}

interface LCommission {
  establishment_id: number;
  booking_id: number;
  amount: number;
  status: "pendiente" | "pagada";
}

type LPlan = Experience & { status: PlanStatus };

interface Db {
  plans: LPlan[];
  version: number;
  seq: number;
  users: LUser[];
  bookings: LBooking[];
  reviews: LReview[];
  favorites: { user_id: number; experience_id: number }[];
  coupons: LCoupon[];
  commissions: LCommission[];
  events: { user_id: number | null; kind: string; data: unknown; at: string }[];
}

const KEY = "0desparche:demo:v3";
const NO_SHOW_PENALTY = 20;
const NO_SHOW_LIMIT = 3;
const ZONES: Record<string, string[]> = {
  chapinero: ["Chapinero", "Chapinero Alto", "Zona G"],
  teusaquillo: ["Teusaquillo"],
  centro: ["La Candelaria"],
  usaquen: ["Usaquén"],
};
const CANCEL_HOURS = 24;
const POINTS_PER_VISIT = 40;
const REFERRAL_POINTS = 50;
const BUDGETS: Record<string, number> = { "30": 30000, "60": 60000, "100": 100000 };

export const REWARDS = [
  { key: "descuento-10", title: "10 % en tu próximo plan", points: 80, percent: 10 },
  { key: "dos-por-uno", title: "2x1 en tu próximo plan", points: 150, percent: 50 },
  { key: "descuento-25", title: "25 % en cualquier plan", points: 220, percent: 25 },
];

export const DEMO = {
  user: { email: "camila@0desparche.co", password: "desparche123" },
  partner: { email: "laura@barrovivo.co", password: "aliado123" },
  admin: { email: "admin@0desparche.co", password: "admin123" },
};

const ALPHABET = "ABCDEFGHJKLMNPQRSTUVWXYZ23456789";

function code(length: number): string {
  let out = "";
  const values = crypto.getRandomValues(new Uint32Array(length));
  for (const v of values) out += ALPHABET[v % ALPHABET.length];
  return out;
}

async function hash(password: string): Promise<string> {
  const data = new TextEncoder().encode(`0desparche:${password}`);
  const digest = await crypto.subtle.digest("SHA-256", data);
  return Array.from(new Uint8Array(digest), (b) => b.toString(16).padStart(2, "0")).join("");
}

function fail(message: string, status = 400): never {
  throw new ApiError(message, status);
}

function readStore(): Db | null {
  try {
    const raw = localStorage.getItem(KEY);
    return raw ? (JSON.parse(raw) as Db) : null;
  } catch {
    return null;
  }
}

function writeStore(db: Db) {
  try {
    localStorage.setItem(KEY, JSON.stringify(db));
  } catch {
    return;
  }
}

async function seedDb(): Promise<Db> {
  const db: Db = { plans: EXPERIENCES.map((e) => ({ ...e, status: "publicado" as PlanStatus })), version: 1, seq: 1, users: [], bookings: [], reviews: [], favorites: [], coupons: [], commissions: [], events: [] };
  const next = () => db.seq++;
  const now = bogotaNow().toISOString();
  const addUser = async (name: string, email: string, password: string, referral: string, extra: Partial<LUser> = {}) => {
    const user: LUser = {
      id: next(),
      name,
      email,
      phone: "300 000 0000",
      role: "user",
      points: 0,
      referral_code: referral,
      establishment_id: null,
      password: await hash(password),
      consent_at: now,
      ...extra,
    };
    db.users.push(user);
    return user;
  };
  const camila = await addUser("Camila Torres", DEMO.user.email, DEMO.user.password, "CAMILA", { points: 120 });
  await addUser("Laura Méndez", DEMO.partner.email, DEMO.partner.password, "LAURAM", {
    role: "partner",
    establishment_id: PLACES.find((p) => p.key === "barro-vivo")!.id,
  });
  await addUser("Equipo 0desparche", DEMO.admin.email, DEMO.admin.password, "EQUIPO", { role: "admin" });
  const reviewers = new Map<string, LUser>();
  for (const [index, [slug, rating, author, comment]] of SEED_REVIEWS.entries()) {
    if (!reviewers.has(author)) {
      reviewers.set(author, await addUser(author, `comunidad${index}@0desparche.co`, code(12), `COM${index}`));
    }
    const exp = EXPERIENCES.find((e) => e.slug === slug)!;
    db.reviews.push({
      id: next(),
      user_id: reviewers.get(author)!.id,
      experience_id: exp.id,
      booking_id: null,
      rating,
      comment,
      author,
      created_at: addDays(today(), -(3 + index)),
    });
  }
  const bySlug = (slug: string) => EXPERIENCES.find((e) => e.slug === slug)!;
  const book = (user: LUser, exp: Experience, offset: number, time: string, people: number, status: BookingStatus) => {
    const unit = finalPrice(exp);
    const booking: LBooking = {
      id: next(),
      code: code(6),
      user_id: user.id,
      experience_id: exp.id,
      day: addDays(today(), offset),
      time,
      people,
      unit_price: unit,
      total: unit * people,
      status,
    };
    db.bookings.push(booking);
    if (status === "asistida") {
      db.commissions.push({
        establishment_id: exp.place.id,
        booking_id: booking.id,
        amount: Math.round(booking.total * exp.place.commission_rate),
        status: offset < -14 ? "pagada" : "pendiente",
      });
    }
    return booking;
  };
  const guests = [...reviewers.values()];
  const ceramica = bySlug("taller-ceramica-torno");
  book(camila, bySlug("escape-room-archivo"), -9, "18:00", 4, "asistida");
  const grafiti = book(camila, bySlug("recorrido-grafiti"), -21, "10:00", 2, "asistida");
  book(camila, ceramica, 0, ceramica.times[ceramica.times.length - 1], 2, "confirmada");
  book(camila, bySlug("cine-terraza"), 5, "19:30", 2, "confirmada");
  book(guests[0], ceramica, -2, "15:00", 3, "asistida");
  book(guests[1], ceramica, -6, "10:00", 2, "asistida");
  book(guests[2], ceramica, -18, "18:30", 4, "asistida");
  book(guests[3], ceramica, -25, "15:00", 2, "asistida");
  book(guests[4], ceramica, 0, ceramica.times[0], 2, "confirmada");
  book(guests[5], ceramica, 3, "15:00", 5, "confirmada");
  db.reviews.push({
    id: next(),
    user_id: camila.id,
    experience_id: grafiti.experience_id,
    booking_id: grafiti.id,
    rating: 5,
    comment: "El artista nos contó cómo pintó el mural del colibrí. Muy recomendado.",
    author: "Camila T.",
    created_at: addDays(today(), -20),
  });
  return db;
}

const COVERS: Record<string, string> = {
  Talleres: "terracota",
  Cafés: "cafe",
  Comida: "amarillo",
  Cultura: "mural",
  Juegos: "noche",
  "Aire libre": "bosque",
  Deporte: "rojo",
  Baile: "rojo",
  Bienestar: "crema",
};

function slugify(text: string): string {
  const plain = text.toLowerCase().normalize("NFD").replace(/[\u0300-\u036f]/g, "");
  return plain.replace(/[^a-z0-9]+/g, "-").replace(/^-+|-+$/g, "").slice(0, 100) || "plan";
}

function checkPlan(input: PlanInput) {
  if (input.title.trim().length < 3) fail("Ponle un nombre al plan");
  if (input.min_people > input.max_people) fail("El mínimo de personas no puede ser mayor que el máximo");
  if (!input.times.length || input.times.some((t) => !/^\d{2}:\d{2}$/.test(t))) fail("Escribe las horas como 15:00");
  if (!input.weekdays.length) fail("Elige al menos un día");
  if (!input.companions.length) fail("Elige con quién se disfruta");
  if (input.promo_percent < 0 || input.promo_percent > 70) fail("La promo va de 0 a 70 %");
}

function managed(e: LPlan): ManagedPlan {
  return {
    id: e.id,
    slug: e.slug,
    status: e.status,
    place: e.place.name,
    zone: e.place.zone,
    cover: e.cover,
    title: e.title,
    tagline: e.tagline,
    description: e.description,
    category: e.category,
    vibe: e.vibe,
    effort: e.effort,
    companions: e.companions,
    includes: e.includes,
    price: e.price,
    duration_min: e.duration_min,
    capacity: e.capacity,
    min_people: e.min_people,
    max_people: e.max_people,
    times: e.times,
    weekdays: e.weekdays,
    promo_percent: e.promo_percent,
    promo_label: e.promo_label,
  };
}

export function resetDemo() {
  try {
    localStorage.removeItem(KEY);
  } catch {
    return;
  }
}

export function localApi(): Api {
  let cache: Db | null = null;
  let ALL: LPlan[] = [];
  const live = () => ALL.filter((e) => e.status === "publicado");

  async function load(): Promise<Db> {
    if (cache) return cache;
    cache = readStore() ?? (await seedDb());
    writeStore(cache);
    ALL = cache.plans;
    return cache;
  }

  async function mutate<T>(fn: (db: Db) => T | Promise<T>): Promise<T> {
    const db = await load();
    const result = await fn(db);
    writeStore(db);
    return result;
  }

  function ratings(db: Db, id: number): [number, number] {
    const list = db.reviews.filter((r) => r.experience_id === id);
    if (!list.length) return [0, 0];
    const avg = list.reduce((sum, r) => sum + r.rating, 0) / list.length;
    return [Math.round(avg * 10) / 10, list.length];
  }

  function card(db: Db, exp: Experience): PlanCard {
    const [rating, review_count] = ratings(db, exp.id);
    return {
      id: exp.id,
      slug: exp.slug,
      title: exp.title,
      tagline: exp.tagline,
      category: exp.category,
      vibe: exp.vibe,
      effort: exp.effort,
      companions: exp.companions,
      price: exp.price,
      final_price: finalPrice(exp),
      promo_percent: exp.promo_percent,
      promo_label: exp.promo_label,
      duration_min: exp.duration_min,
      zone: exp.place.zone,
      place: exp.place.name,
      lat: exp.place.lat,
      lng: exp.place.lng,
      cover: exp.cover,
      photo: "",
      rating,
      review_count,
    };
  }

  function bySlug(slug: string): Experience {
    return live().find((e) => e.slug === slug) ?? fail("Ese plan no existe o ya no está disponible", 404);
  }

  function slots(db: Db, exp: Experience, day: string): Availability {
    if (day < today() || !exp.weekdays.includes(weekday(day))) return { day, open: false, slots: [] };
    const taken: Record<string, number> = {};
    db.bookings
      .filter((b) => b.experience_id === exp.id && b.day === day && b.status !== "cancelada")
      .forEach((b) => (taken[b.time] = (taken[b.time] ?? 0) + b.people));
    const list = exp.times
      .filter((t) => day !== today() || startsInHours(day, t) > 0.5)
      .map((t) => ({ time: t, spots: Math.max(exp.capacity - (taken[t] ?? 0), 0) }));
    return { day, open: list.length > 0, slots: list };
  }

  function isOpen(db: Db, exp: Experience, days: string[]): boolean {
    return days.some((d) => slots(db, exp, d).slots.some((s) => s.spots > 0));
  }

  async function currentUser(): Promise<LUser> {
    const db = await load();
    const token = getToken();
    const id = token?.startsWith("local:") ? Number(token.slice(6)) : NaN;
    const user = db.users.find((u) => u.id === id && !u.deleted);
    if (!user) fail("Entra a tu cuenta para continuar", 401);
    return user;
  }

  function publicUser(user: LUser): User {
    return {
      id: user.id,
      name: user.name,
      email: user.email,
      phone: user.phone,
      role: user.role,
      points: user.points,
      no_shows: user.no_shows ?? 0,
      referral_code: user.referral_code,
      establishment_id: user.establishment_id,
    };
  }

  function bookingOut(db: Db, b: LBooking): Booking {
    const exp = ALL.find((e) => e.id === b.experience_id)!;
    const reviewed = db.reviews.some((r) => r.booking_id === b.id);
    return {
      id: b.id,
      code: b.code,
      day: b.day,
      time: b.time,
      people: b.people,
      unit_price: b.unit_price,
      total: b.total,
      status: b.status,
      can_cancel: b.status === "confirmada" && (db.users.find((u) => u.id === b.user_id)?.no_shows ?? 0) < NO_SHOW_LIMIT && startsInHours(b.day, b.time) > CANCEL_HOURS,
      can_review: b.status === "asistida" && !reviewed,
      experience: card(db, exp),
    };
  }

  async function owned(codeValue: string): Promise<[Db, LUser, LBooking]> {
    const user = await currentUser();
    const db = await load();
    const booking = db.bookings.find((b) => b.code === codeValue.toUpperCase() && b.user_id === user.id);
    if (!booking) fail("No encontramos esa reserva", 404);
    return [db, user, booking];
  }

  function rewardsOf(db: Db, user: LUser): Rewards {
    return {
      points: user.points,
      catalog: REWARDS,
      coupons: db.coupons
        .filter((c) => c.user_id === user.id)
        .reverse()
        .map(({ code: c, title, percent, used }) => ({ code: c, title, percent, used })),
    };
  }

  function affinity(db: Db): Record<string, number> {
    const token = getToken();
    const id = token?.startsWith("local:") ? Number(token.slice(6)) : NaN;
    const likes: Record<string, number> = {};
    const add = (category: string | undefined, value: number) => {
      if (category) likes[category] = Math.min(1, (likes[category] ?? 0) + value);
    };
    db.bookings
      .filter((b) => b.user_id === id && b.status !== "cancelada")
      .forEach((b) => add(ALL.find((e) => e.id === b.experience_id)?.category, 0.3));
    db.events
      .filter((ev) => ev.user_id === id && ev.kind === "vista_plan")
      .slice(-60)
      .forEach((ev) => {
        const slug = (ev.data as { plan?: string }).plan;
        add(ALL.find((e) => e.slug === slug)?.category, 0.1);
      });
    return likes;
  }

  function session(user: LUser): Session {
    return { token: `local:${user.id}`, user: publicUser(user) };
  }

  return {
    mode: "local",

    async plans() {
      const db = await load();
      return live().map((e) => card(db, e));
    },

    async recommend(q: RecommendQuery): Promise<Recommendation> {
      const db = await load();
      const t = today();
      let days: string[];
      if (q.cuando === "hoy") days = [t];
      else if (q.cuando === "finde") {
        const wd = weekday(t);
        if (wd === 6) days = [t];
        else {
          const sat = addDays(t, (5 - wd + 7) % 7);
          days = [sat, addDays(sat, 1)];
        }
      } else days = Array.from({ length: 7 }, (_, i) => addDays(t, i));
      const limit = BUDGETS[q.presupuesto];
      const open = live().filter((e) => isOpen(db, e, days));
      const fits = (e: Experience, strict: boolean, stretch: number) => {
        if (limit !== undefined && finalPrice(e) > limit * stretch) return false;
        if (strict && q.con !== "cualquiera" && !e.companions.includes(q.con)) return false;
        return true;
      };
      const likes = affinity(db);
      const zone = ZONES[q.donde ?? "cualquiera"];
      const score = (e: Experience) => {
        const [r, c] = ratings(db, e.id);
        const near = zone && zone.includes(e.place.zone) ? 1.2 : 0;
        return (r || 4) + Math.min(c, 5) * 0.05 + (e.promo_percent ? 0.3 : 0) + near + (likes[e.category] ?? 0);
      };
      let relaxed = false;
      let note = "";
      let picked = open.filter((e) => fits(e, true, 1));
      if (picked.length < 3) {
        relaxed = true;
        picked = open.filter((e) => fits(e, false, 1));
        note = "Encontramos pocos planes exactos, así que sumamos algunos que también te pueden servir";
      }
      if (picked.length < 3) {
        picked = open.filter((e) => fits(e, false, 1.4));
        note = "Encontramos pocos planes dentro de tu presupuesto, así que sumamos unos un poco por encima";
      }
      if (picked.length < 3 && q.cuando === "hoy") {
        const week = Array.from({ length: 7 }, (_, i) => addDays(t, i));
        picked = picked.concat(live().filter((e) => !picked.includes(e) && isOpen(db, e, week) && fits(e, false, 1.4)));
        relaxed = true;
        note = "Para hoy quedan pocos cupos, así que te mostramos también planes de esta semana";
      }
      const ordered = [...picked].sort((a, b) => score(b) - score(a));
      const chosen: Experience[] = [];
      const used = new Set<string>();
      for (const e of ordered) {
        if (!used.has(e.category)) {
          chosen.push(e);
          used.add(e.category);
        }
        if (chosen.length === 5) break;
      }
      for (const e of ordered) {
        if (chosen.length >= 5) break;
        if (!chosen.includes(e)) chosen.push(e);
      }
      return { plans: chosen.slice(0, 5).map((e) => card(db, e)), relaxed, note };
    },

    async plan(slug): Promise<PlanDetail> {
      const db = await load();
      const exp = bySlug(slug);
      const reviews = db.reviews
        .filter((r) => r.experience_id === exp.id)
        .sort((a, b) => b.created_at.localeCompare(a.created_at))
        .slice(0, 12)
        .map((r) => ({ id: r.id, author: r.author, rating: r.rating, comment: r.comment, created_at: r.created_at, verified: true }));
      return {
        ...card(db, exp),
        description: exp.description,
        includes: exp.includes,
        address: exp.place.address,
        times: exp.times,
        weekdays: exp.weekdays,
        min_people: exp.min_people,
        max_people: exp.max_people,
        photo_credit: "",
        cancel_hours: CANCEL_HOURS,
        reviews,
      };
    },

    async availability(slug, day) {
      return slots(await load(), bySlug(slug), day);
    },

    async register(input: RegisterInput) {
      if (!input.consent) fail("Necesitamos tu autorización para tratar tus datos y poder reservar");
      const password = await hash(input.password);
      return mutate((db) => {
        const email = input.email.trim().toLowerCase();
        if (db.users.some((u) => u.email === email)) fail("Ya hay una cuenta con ese correo. Prueba entrando", 409);
        const sponsor = input.referral ? db.users.find((u) => u.referral_code === input.referral!.toUpperCase()) : undefined;
        if (sponsor) sponsor.points += REFERRAL_POINTS;
        let referral = code(6);
        while (db.users.some((u) => u.referral_code === referral)) referral = code(6);
        const user: LUser = {
          id: db.seq++,
          name: input.name.trim(),
          email,
          phone: input.phone.trim(),
          role: "user",
          points: sponsor ? REFERRAL_POINTS : 0,
          referral_code: referral,
          establishment_id: null,
          password,
          consent_at: bogotaNow().toISOString(),
        };
        db.users.push(user);
        return session(user);
      });
    },

    async login(input) {
      const db = await load();
      const user = db.users.find((u) => u.email === input.email.trim().toLowerCase() && !u.deleted);
      if (!user || user.password !== (await hash(input.password))) fail("El correo o la contraseña no coinciden", 401);
      return session(user);
    },

    async me() {
      return publicUser(await currentUser());
    },

    async book(input: BookingInput) {
      const user = await currentUser();
      return mutate((db) => {
        const exp = live().find((e) => e.id === input.experience_id) ?? fail("Ese plan no existe o ya no está disponible", 404);
        if (input.people < exp.min_people || input.people > exp.max_people) {
          fail(`Este plan es para ${exp.min_people} a ${exp.max_people} personas`);
        }
        const slot = slots(db, exp, input.day).slots.find((s) => s.time === input.time);
        if (!slot) fail("Esa hora ya no está disponible, elige otra", 409);
        if (slot.spots < input.people) fail(`Solo quedan ${slot.spots} cupos a esa hora`, 409);
        const unit = finalPrice(exp);
        let total = unit * input.people;
        if (input.coupon) {
          const coupon = db.coupons.find((c) => c.code === input.coupon!.toUpperCase() && c.user_id === user.id);
          if (!coupon || coupon.used) fail("Ese cupón no es válido o ya lo usaste");
          if (coupon.reward === "dos-por-uno" && input.people < 2) fail("El 2x1 aplica para reservas de 2 personas o más");
          total = Math.round((total * (100 - coupon.percent)) / 100 / 100) * 100;
          coupon.used = true;
        }
        let value = code(6);
        while (db.bookings.some((b) => b.code === value)) value = code(6);
        const booking: LBooking = {
          id: db.seq++,
          code: value,
          user_id: user.id,
          experience_id: exp.id,
          day: input.day,
          time: input.time,
          people: input.people,
          unit_price: unit,
          total,
          status: "confirmada",
        };
        db.bookings.push(booking);
        return bookingOut(db, booking);
      });
    },

    async bookings() {
      const user = await currentUser();
      const db = await load();
      return db.bookings
        .filter((b) => b.user_id === user.id)
        .sort((a, b) => `${a.day}${a.time}`.localeCompare(`${b.day}${b.time}`))
        .map((b) => bookingOut(db, b));
    },

    async booking(codeValue) {
      const [db, , booking] = await owned(codeValue);
      return bookingOut(db, booking);
    },

    async cancel(codeValue) {
      const [db, user, booking] = await owned(codeValue);
      if (booking.status !== "confirmada") fail("Esta reserva ya no se puede cancelar", 409);
      if ((user.no_shows ?? 0) >= NO_SHOW_LIMIT) fail(`Por ${NO_SHOW_LIMIT} inasistencias ya no puedes cancelar gratis`, 409);
      if (startsInHours(booking.day, booking.time) <= CANCEL_HOURS) {
        fail(`Solo puedes cancelar gratis hasta ${CANCEL_HOURS} horas antes del plan`, 409);
      }
      booking.status = "cancelada";
      writeStore(db);
      return bookingOut(db, booking);
    },

    async review(codeValue, input) {
      const [db, user, booking] = await owned(codeValue);
      if (booking.status !== "asistida") fail("Puedes dejar tu reseña después de asistir al plan", 403);
      if (db.reviews.some((r) => r.booking_id === booking.id)) fail("Ya dejaste tu reseña para este plan", 409);
      const [first, last] = user.name.split(" ");
      db.reviews.push({
        id: db.seq++,
        user_id: user.id,
        experience_id: booking.experience_id,
        booking_id: booking.id,
        rating: input.rating,
        comment: input.comment.trim(),
        author: last ? `${first} ${last[0]}.` : first,
        created_at: today(),
      });
      writeStore(db);
      return bookingOut(db, booking);
    },

    async favorites() {
      const user = await currentUser();
      const db = await load();
      return db.favorites.filter((f) => f.user_id === user.id).map((f) => f.experience_id).reverse();
    },

    async setFavorite(id, on) {
      const user = await currentUser();
      return mutate((db) => {
        db.favorites = db.favorites.filter((f) => !(f.user_id === user.id && f.experience_id === id));
        if (on) db.favorites.push({ user_id: user.id, experience_id: id });
        return db.favorites.filter((f) => f.user_id === user.id).map((f) => f.experience_id).reverse();
      });
    },

    async rewards() {
      const user = await currentUser();
      return rewardsOf(await load(), user);
    },

    async redeem(key) {
      const user = await currentUser();
      return mutate((db) => {
        const reward = REWARDS.find((r) => r.key === key) ?? fail("Ese beneficio no existe", 404);
        if (user.points < reward.points) fail(`Te faltan ${reward.points - user.points} puntos para este beneficio`, 409);
        user.points -= reward.points;
        db.coupons.push({ code: code(8), user_id: user.id, reward: reward.key, title: reward.title, percent: reward.percent, used: false });
        return rewardsOf(db, user);
      });
    },

    async exportData() {
      const user = await currentUser();
      const db = await load();
      return {
        perfil: publicUser(user),
        autorizacion_datos: user.consent_at,
        reservas: db.bookings
          .filter((b) => b.user_id === user.id)
          .map((b) => ({ codigo: b.code, plan: ALL.find((e) => e.id === b.experience_id)?.title, dia: b.day, hora: b.time, personas: b.people, total: b.total, estado: b.status })),
        resenas: db.reviews.filter((r) => r.user_id === user.id).map((r) => ({ plan_id: r.experience_id, calificacion: r.rating, comentario: r.comment })),
        favoritos: db.favorites.filter((f) => f.user_id === user.id).map((f) => f.experience_id),
      };
    },

    async erase() {
      const user = await currentUser();
      await mutate((db) => {
        db.favorites = db.favorites.filter((f) => f.user_id !== user.id);
        db.coupons = db.coupons.filter((c) => c.user_id !== user.id);
        db.bookings.filter((b) => b.user_id === user.id && b.status === "confirmada").forEach((b) => (b.status = "cancelada"));
        db.reviews.filter((r) => r.user_id === user.id).forEach((r) => (r.author = "Usuario anónimo"));
        const target = db.users.find((u) => u.id === user.id)!;
        Object.assign(target, { name: "Usuario eliminado", email: `eliminado-${user.id}@0desparche.co`, phone: "", points: 0, deleted: true });
      });
    },

    async partnerSummary(): Promise<PartnerSummary> {
      const user = await currentUser();
      if (user.role !== "partner" || !user.establishment_id) fail("Esta sección es solo para aliados", 403);
      const db = await load();
      const place = PLACES.find((p) => p.id === user.establishment_id)!;
      const ids = new Set(ALL.filter((e) => e.place.id === place.id).map((e) => e.id));
      const list = db.bookings
        .filter((b) => ids.has(b.experience_id))
        .sort((a, b) => `${a.day}${a.time}`.localeCompare(`${b.day}${b.time}`));
      const row = (b: LBooking) => ({
        code: b.code,
        guest: db.users.find((u) => u.id === b.user_id)?.name ?? "Cliente",
        experience: ALL.find((e) => e.id === b.experience_id)!.title,
        day: b.day,
        time: b.time,
        people: b.people,
        total: b.total,
        status: b.status,
      });
      const attended = list.filter((b) => b.status === "asistida");
      const commissions = db.commissions.filter((c) => c.establishment_id === place.id);
      const t = today();
      return {
        establishment: place.name,
        zone: place.zone,
        commission_rate: place.commission_rate,
        visits: attended.length,
        guests: attended.reduce((s, b) => s + b.people, 0),
        revenue: attended.reduce((s, b) => s + b.total, 0),
        commission_pending: commissions.filter((c) => c.status === "pendiente").reduce((s, c) => s + c.amount, 0),
        commission_paid: commissions.filter((c) => c.status === "pagada").reduce((s, c) => s + c.amount, 0),
        today: list.filter((b) => b.day === t && b.status !== "cancelada").map(row),
        upcoming: list.filter((b) => b.day > t && b.status === "confirmada").slice(0, 20).map(row),
        recent: [...attended].reverse().slice(0, 10).map(row),
      };
    },

    async checkin(value): Promise<CheckinResult> {
      const user = await currentUser();
      if (user.role !== "partner" || !user.establishment_id) fail("Esta sección es solo para aliados", 403);
      return mutate((db) => {
        const place = PLACES.find((p) => p.id === user.establishment_id)!;
        const booking = db.bookings.find((b) => b.code === value.trim().toUpperCase());
        const exp = booking ? ALL.find((e) => e.id === booking.experience_id) : undefined;
        if (!booking || !exp || exp.place.id !== place.id) fail("Ese código no corresponde a una reserva de tu negocio", 404);
        if (booking.status === "asistida") fail("Esta reserva ya estaba registrada como asistida", 409);
        if (booking.status === "cancelada") fail("Esta reserva fue cancelada por el cliente", 409);
        if (booking.day !== today()) {
          const [y, m, d] = booking.day.split("-");
          fail(`Esta reserva es para el ${d}/${m}/${y} a las ${booking.time}`, 409);
        }
        const guest = db.users.find((u) => u.id === booking.user_id)!;
        const amount = Math.round(booking.total * place.commission_rate);
        booking.status = "asistida";
        guest.points += POINTS_PER_VISIT;
        db.commissions.push({ establishment_id: place.id, booking_id: booking.id, amount, status: "pendiente" });
        return { code: booking.code, guest: guest.name, people: booking.people, experience: exp.title, points: POINTS_PER_VISIT, commission: amount };
      });
    },

    async noShow(value): Promise<PartnerBooking> {
      const user = await currentUser();
      if (user.role !== "partner" || !user.establishment_id) fail("Esta sección es solo para aliados", 403);
      return mutate((db) => {
        const place = PLACES.find((p) => p.id === user.establishment_id)!;
        const booking = db.bookings.find((b) => b.code === value.trim().toUpperCase());
        const exp = booking ? ALL.find((e) => e.id === booking.experience_id) : undefined;
        if (!booking || !exp || exp.place.id !== place.id) fail("Ese código no corresponde a una reserva de tu negocio", 404);
        if (booking.status !== "confirmada") fail("Solo puedes marcar reservas confirmadas", 409);
        if (booking.day > today()) fail("Esta reserva todavía no ha pasado", 409);
        const guest = db.users.find((u) => u.id === booking.user_id)!;
        booking.status = "no_asistio";
        guest.points = Math.max(0, guest.points - NO_SHOW_PENALTY);
        guest.no_shows = (guest.no_shows ?? 0) + 1;
        return {
          code: booking.code,
          guest: guest.name,
          experience: exp.title,
          day: booking.day,
          time: booking.time,
          people: booking.people,
          total: booking.total,
          status: booking.status,
        };
      });
    },

    async myPlans(): Promise<ManagedPlan[]> {
      const user = await currentUser();
      if (user.role !== "partner" || !user.establishment_id) fail("Esta sección es solo para aliados", 403);
      await load();
      return ALL.filter((e) => e.place.id === user.establishment_id).map(managed);
    },

    async savePlan(id, input): Promise<ManagedPlan> {
      const user = await currentUser();
      if (user.role !== "partner" || !user.establishment_id) fail("Esta sección es solo para aliados", 403);
      checkPlan(input);
      return mutate((db) => {
        if (id !== null) {
          const exp = db.plans.find((e) => e.id === id && e.place.id === user.establishment_id);
          if (!exp) fail("Ese plan no es de tu negocio", 404);
          Object.assign(exp, input);
          return managed(exp);
        }
        const place = PLACES.find((p) => p.id === user.establishment_id)!;
        const base = slugify(input.title);
        let slug = base;
        for (let n = 2; db.plans.some((e) => e.slug === slug); n++) slug = `${base}-${n}`;
        const exp: LPlan = { ...input, id: Math.max(...db.plans.map((e) => e.id)) + 1, slug, place, cover: COVERS[input.category] ?? "crema", status: "pendiente" };
        db.plans.push(exp);
        return managed(exp);
      });
    },

    async adminPlans(): Promise<ManagedPlan[]> {
      const user = await currentUser();
      if (user.role !== "admin") fail("Esta sección es solo para el equipo de 0desparche", 403);
      await load();
      const order: Record<string, number> = { pendiente: 0, publicado: 1, oculto: 2 };
      return ALL.map(managed).sort((a, b) => order[a.status] - order[b.status]);
    },

    async setPlanStatus(id, status): Promise<ManagedPlan> {
      const user = await currentUser();
      if (user.role !== "admin") fail("Esta sección es solo para el equipo de 0desparche", 403);
      return mutate((db) => {
        const exp = db.plans.find((e) => e.id === id) ?? fail("Ese plan no existe", 404);
        exp.status = status;
        return managed(exp);
      });
    },

    async track(kind, data = {}) {
      const token = getToken();
      const id = token?.startsWith("local:") ? Number(token.slice(6)) : null;
      await mutate((db) => {
        db.events.push({ user_id: id, kind, data, at: bogotaNow().toISOString() });
        db.events = db.events.slice(-200);
      });
    },
  };
}
