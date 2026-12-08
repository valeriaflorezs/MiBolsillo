import { describe, expect, it } from "vitest";
import { ipFromHeaders } from "../client-ip";

const h = (o: Record<string, string>) => new Headers(o);

describe("ipFromHeaders", () => {
  it("prefiere X-Real-IP (lo fija el edge de Railway)", () => {
    expect(ipFromHeaders(h({ "x-real-ip": "203.0.113.9", "x-forwarded-for": "1.1.1.1, 203.0.113.9" }))).toBe("203.0.113.9");
  });
  it("sin X-Real-IP usa el último valor de X-Forwarded-For, no el que envía el cliente", () => {
    expect(ipFromHeaders(h({ "x-forwarded-for": "6.6.6.6, 203.0.113.9" }))).toBe("203.0.113.9");
  });
  it("ignora valores que no son IP", () => {
    expect(ipFromHeaders(h({ "x-real-ip": "<script>", "x-forwarded-for": "nope" }))).toBe("unknown");
  });
  it("sin cabeceras devuelve unknown", () => {
    expect(ipFromHeaders(h({}))).toBe("unknown");
  });
});
