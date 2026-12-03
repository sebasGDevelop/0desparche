import { addDays, startsInHours, today } from "./clock";

const money = new Intl.NumberFormat("es-CO", { maximumFractionDigits: 0 });

export function price(value: number): string {
  return `$${money.format(value)}`;
}

const DAYS = ["lunes", "martes", "miércoles", "jueves", "viernes", "sábado", "domingo"];
const DAYS_SHORT = ["Lun", "Mar", "Mié", "Jue", "Vie", "Sáb", "Dom"];
const MONTHS = ["enero", "febrero", "marzo", "abril", "mayo", "junio", "julio", "agosto", "septiembre", "octubre", "noviembre", "diciembre"];
const MONTHS_SHORT = ["ene", "feb", "mar", "abr", "may", "jun", "jul", "ago", "sep", "oct", "nov", "dic"];

function parts(day: string) {
  const date = new Date(`${day}T00:00:00Z`);
  return { wd: (date.getUTCDay() + 6) % 7, d: date.getUTCDate(), m: date.getUTCMonth() };
}

export function dayLabel(day: string): string {
  if (day === today()) return "Hoy";
  if (day === addDays(today(), 1)) return "Mañana";
  const { wd, d, m } = parts(day);
  const name = DAYS[wd];
  return `${name.charAt(0).toUpperCase()}${name.slice(1)} ${d} de ${MONTHS[m]}`;
}

export function dayChip(day: string): { top: string; bottom: string } {
  const { wd, d, m } = parts(day);
  const bottom = `${d} ${MONTHS_SHORT[m]}`;
  if (day === today()) return { top: "Hoy", bottom };
  if (day === addDays(today(), 1)) return { top: "Mañana", bottom };
  return { top: DAYS_SHORT[wd], bottom };
}

export function timeLabel(time: string): string {
  const [h, m] = time.split(":").map(Number);
  const suffix = h >= 12 ? "p. m." : "a. m.";
  const hour = h % 12 === 0 ? 12 : h % 12;
  return `${hour}:${String(m).padStart(2, "0")} ${suffix}`;
}

export function duration(minutes: number): string {
  if (minutes < 60) return `${minutes} min`;
  const h = Math.floor(minutes / 60);
  const m = minutes % 60;
  const hours = `${h} ${h === 1 ? "hora" : "horas"}`;
  return m ? `${hours} y ${m} min` : hours;
}

export function peopleLabel(count: number): string {
  return `${count} ${count === 1 ? "persona" : "personas"}`;
}

export function firstName(name: string): string {
  return name.split(" ")[0] ?? name;
}

export function untilLabel(day: string, time: string): string {
  const hours = startsInHours(day, time);
  if (hours <= 0) return hours > -2 ? "Es ahora" : day === today() ? "Era hoy" : "Ya pasó";
  if (hours < 1) return `Faltan ${Math.max(1, Math.round(hours * 60))} min`;
  if (day === today()) return `Faltan ${Math.round(hours)} h`;
  if (day === addDays(today(), 1)) return "Mañana";
  const days = Math.round((Date.parse(`${day}T00:00:00Z`) - Date.parse(`${today()}T00:00:00Z`)) / 86_400_000);
  return `En ${days} días`;
}
