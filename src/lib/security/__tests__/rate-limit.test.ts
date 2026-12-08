import { describe, expect, it } from "vitest";
import { clear, hit, isBlocked } from "../rate-limit-store";

// Sin REDIS_URL el límite funciona en memoria.
describe("rate-limit (memoria)", () => {
  it("bloquea al superar el máximo y se limpia", async () => {
    const key = `t:${Math.random()}`;
    for (let i = 0; i < 3; i++) expect(await hit(key, 3, 60_000)).toBe(false);
    expect(await isBlocked(key, 3)).toBe(true);
    expect(await hit(key, 3, 60_000)).toBe(true);
    await clear(key);
    expect(await isBlocked(key, 3)).toBe(false);
  });

  it("la ventana vence", async () => {
    const key = `t:${Math.random()}`;
    expect(await hit(key, 1, 20)).toBe(false);
    expect(await hit(key, 1, 20)).toBe(true);
    await new Promise((r) => setTimeout(r, 30));
    expect(await hit(key, 1, 20)).toBe(false);
  });
});
