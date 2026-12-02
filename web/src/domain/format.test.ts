import { describe, expect, it } from "vitest";
import { addDays, today } from "./clock";
import { dayLabel, duration, peopleLabel, price, timeLabel } from "./format";

describe("formatos", () => {
  it("muestra precios en pesos colombianos sin decimales", () => {
    expect(price(72000)).toBe("$72.000");
  });

  it("muestra horas en formato de 12 horas", () => {
    expect(timeLabel("18:30")).toBe("6:30 p. m.");
    expect(timeLabel("10:00")).toBe("10:00 a. m.");
  });

  it("nombra hoy y mañana con palabras", () => {
    expect(dayLabel(today())).toBe("Hoy");
    expect(dayLabel(addDays(today(), 1))).toBe("Mañana");
  });

  it("describe duraciones y personas en lenguaje natural", () => {
    expect(duration(90)).toBe("1 hora y 30 min");
    expect(duration(180)).toBe("3 horas");
    expect(peopleLabel(1)).toBe("1 persona");
  });

  it("no usa puntos medios como separadores", () => {
    expect([dayLabel(addDays(today(), 3)), duration(150), timeLabel("19:30")].join(" ")).not.toContain("·");
  });
});
