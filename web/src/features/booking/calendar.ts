import type { Booking } from "@/domain/types";

function stamp(day: string, time: string, plusMinutes = 0): string {
  const date = new Date(`${day}T${time}:00-05:00`);
  date.setMinutes(date.getMinutes() + plusMinutes);
  return date.toISOString().replace(/[-:]/g, "").replace(/\.\d{3}/, "");
}

export function downloadIcs(booking: Booking) {
  const exp = booking.experience;
  const lines = [
    "BEGIN:VCALENDAR",
    "VERSION:2.0",
    "PRODID:-//0desparche//ES",
    "BEGIN:VEVENT",
    `UID:${booking.code}@0desparche.co`,
    `DTSTAMP:${stamp(new Date().toISOString().slice(0, 10), "00:00")}`,
    `DTSTART:${stamp(booking.day, booking.time)}`,
    `DTEND:${stamp(booking.day, booking.time, exp.duration_min)}`,
    `SUMMARY:${exp.title} con 0desparche`,
    `LOCATION:${exp.place}, ${exp.zone}, Bogotá`,
    `DESCRIPTION:Código de reserva ${booking.code}. Muestra tu QR al llegar.`,
    "END:VEVENT",
    "END:VCALENDAR",
  ];
  const blob = new Blob([lines.join("\r\n")], { type: "text/calendar;charset=utf-8" });
  const url = URL.createObjectURL(blob);
  const link = document.createElement("a");
  link.href = url;
  link.download = `0desparche-${booking.code}.ics`;
  document.body.appendChild(link);
  link.click();
  link.remove();
  URL.revokeObjectURL(url);
}
