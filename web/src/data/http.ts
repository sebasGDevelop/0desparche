import { ApiError, getToken, type Api } from "./api";

async function call<T>(base: string, path: string, init: RequestInit = {}): Promise<T> {
  const headers = new Headers(init.headers);
  headers.set("Content-Type", "application/json");
  const token = getToken();
  if (token) headers.set("Authorization", `Bearer ${token}`);
  let response: Response;
  try {
    response = await fetch(`${base}${path}`, { ...init, headers });
  } catch {
    throw new ApiError("No hay conexión. Revisa tu internet e intenta otra vez", 0);
  }
  if (response.status === 204) return undefined as T;
  const body = await response.json().catch(() => ({}));
  if (!response.ok) {
    const detail = typeof body.detail === "string" ? body.detail : "Revisa los datos e intenta otra vez";
    throw new ApiError(detail, response.status);
  }
  return body as T;
}

export function httpApi(base: string): Api {
  const get = <T,>(path: string) => call<T>(base, path);
  const send = <T,>(method: string, path: string, body?: unknown) =>
    call<T>(base, path, { method, body: body === undefined ? undefined : JSON.stringify(body) });

  return {
    mode: "nube",
    plans: () => get("/api/planes"),
    recommend: (q) => get(`/api/planes/recomendados?cuando=${q.cuando}&con=${q.con}&presupuesto=${q.presupuesto}&donde=${q.donde ?? "cualquiera"}`),
    plan: (slug) => get(`/api/planes/${slug}`),
    availability: (slug, day) => get(`/api/planes/${slug}/disponibilidad?dia=${day}`),
    register: (input) => send("POST", "/api/auth/registro", input),
    login: (input) => send("POST", "/api/auth/entrar", input),
    me: () => get("/api/yo"),
    book: (input) => send("POST", "/api/reservas", input),
    bookings: () => get("/api/reservas"),
    booking: (code) => get(`/api/reservas/${code}`),
    cancel: (code) => send("POST", `/api/reservas/${code}/cancelar`),
    review: (code, input) => send("POST", `/api/reservas/${code}/resena`, input),
    favorites: () => get("/api/yo/favoritos"),
    setFavorite: (id, on) => send(on ? "PUT" : "DELETE", `/api/yo/favoritos/${id}`),
    rewards: () => get("/api/yo/puntos"),
    redeem: (key) => send("POST", `/api/yo/puntos/${key}`),
    exportData: () => get("/api/yo/datos"),
    erase: () => send("DELETE", "/api/yo"),
    partnerSummary: () => get("/api/aliado/resumen"),
    checkin: (code) => send("POST", "/api/aliado/asistencia", { code }),
    noShow: (code) => send("POST", "/api/aliado/inasistencia", { code }),
    myPlans: () => get("/api/aliado/planes"),
    savePlan: (id, input) => (id === null ? send("POST", "/api/aliado/planes", input) : send("PUT", `/api/aliado/planes/${id}`, input)),
    adminPlans: () => get("/api/admin/planes"),
    setPlanStatus: (id, status) => send("PUT", `/api/admin/planes/${id}/estado`, { status }),
    track: (kind, data = {}) => send<void>("POST", "/api/eventos", { kind, data }).catch(() => undefined),
  };
}
