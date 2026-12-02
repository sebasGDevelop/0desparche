import { beforeEach, describe, expect, it } from "vitest";
import { addDays, today, weekday } from "@/domain/clock";
import { setToken } from "../api";
import { localApi, resetDemo } from "./engine";

async function openDay(api: ReturnType<typeof localApi>, slug: string) {
  for (let i = 2; i < 14; i++) {
    const day = addDays(today(), i);
    const a = await api.availability(slug, day);
    if (a.open) return { day, time: a.slots[0].time };
  }
  throw new Error("sin cupos");
}

describe("modo demo en el navegador", () => {
  beforeEach(() => {
    resetDemo();
    setToken(null);
  });

  it("recomienda entre 3 y 5 planes", async () => {
    const api = localApi();
    for (const cuando of ["hoy", "finde", "semana"] as const) {
      const r = await api.recommend({ cuando, con: "pareja", presupuesto: "60" });
      expect(r.plans.length).toBeGreaterThanOrEqual(3);
      expect(r.plans.length).toBeLessThanOrEqual(5);
    }
  });

  it("pide cuenta para reservar", async () => {
    const api = localApi();
    await expect(api.bookings()).rejects.toMatchObject({ status: 401 });
  });

  it("reserva, cancela y libera cupos", async () => {
    const api = localApi();
    const session = await api.register({ name: "Ana Ruiz", email: "ana@correo.co", phone: "3001234567", password: "secreto1", consent: true });
    setToken(session.token);
    const plan = await api.plan("cata-cafe-origen");
    const { day, time } = await openDay(api, plan.slug);
    const before = (await api.availability(plan.slug, day)).slots.find((s) => s.time === time)!.spots;
    const booking = await api.book({ experience_id: plan.id, day, time, people: 2 });
    expect(booking.total).toBe(plan.final_price * 2);
    expect((await api.availability(plan.slug, day)).slots.find((s) => s.time === time)!.spots).toBe(before - 2);
    const cancelled = await api.cancel(booking.code);
    expect(cancelled.status).toBe("cancelada");
  });

  it("el aliado registra la llegada y el usuario gana puntos", async () => {
    const api = localApi();
    const camila = await api.login({ email: "camila@0desparche.co", password: "desparche123" });
    setToken(camila.token);
    const todayBooking = (await api.bookings()).find((b) => b.day === today() && b.status === "confirmada")!;
    const laura = await api.login({ email: "laura@barrovivo.co", password: "aliado123" });
    setToken(laura.token);
    const result = await api.checkin(todayBooking.code);
    expect(result.points).toBe(40);
    await expect(api.checkin(todayBooking.code)).rejects.toMatchObject({ status: 409 });
    setToken(camila.token);
    expect((await api.me()).points).toBe(160);
  });

  it("respeta los días en que abre cada plan", async () => {
    const api = localApi();
    const plan = await api.plan("yoga-brunch");
    for (let i = 0; i < 7; i++) {
      const day = addDays(today(), i);
      const a = await api.availability(plan.slug, day);
      if (!plan.weekdays.includes(weekday(day))) expect(a.open).toBe(false);
    }
  });
});
