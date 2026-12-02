const OFFSET_MS = 5 * 60 * 60 * 1000;

export function bogotaNow(): Date {
  return new Date(Date.now() - OFFSET_MS);
}

export function isoDay(date: Date): string {
  return date.toISOString().slice(0, 10);
}

export function today(): string {
  return isoDay(bogotaNow());
}

export function addDays(day: string, amount: number): string {
  const date = new Date(`${day}T00:00:00Z`);
  date.setUTCDate(date.getUTCDate() + amount);
  return isoDay(date);
}

export function weekday(day: string): number {
  return (new Date(`${day}T00:00:00Z`).getUTCDay() + 6) % 7;
}

export function startsInHours(day: string, time: string): number {
  const start = Date.parse(`${day}T${time}:00Z`);
  return (start - bogotaNow().getTime()) / 3_600_000;
}
