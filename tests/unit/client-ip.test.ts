import { describe, expect, it } from "vitest";
import { ipFromHeaders } from "@/lib/client-ip";

describe("ipFromHeaders", () => {
  it("prend la première adresse de x-forwarded-for", () => {
    expect(ipFromHeaders(new Headers({ "x-forwarded-for": "203.0.113.7, 10.0.0.1" }))).toBe("203.0.113.7");
  });
  it("se replie sur x-real-ip puis « local »", () => {
    expect(ipFromHeaders(new Headers({ "x-real-ip": "198.51.100.2" }))).toBe("198.51.100.2");
    expect(ipFromHeaders(new Headers())).toBe("local");
  });
});
