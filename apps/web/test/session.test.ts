import { describe, expect, it } from "vitest";
import { readJson, sameOrigin, shortId } from "@/lib/server/session";

describe("sameOrigin", () => {
  const req = (origin?: string) => new Request("https://ductila.example/api/progress", { method: "PUT", headers: origin ? { origin } : {} });
  it("accepts our own origin only", () => {
    expect(sameOrigin(req("https://ductila.example"))).toBe(true);
    expect(sameOrigin(req("https://evil.example"))).toBe(false);
    expect(sameOrigin(req("https://ductila.example.evil.example"))).toBe(false);
    expect(sameOrigin(req("not a url"))).toBe(false);
    expect(sameOrigin(req())).toBe(false);
  });
  it("goes by the Host header behind a proxy, whose request URL is the app's own address", () => {
    const proxied = (origin: string) => new Request("http://localhost:3000/api/progress", { method: "PUT", headers: { origin, host: "ductila.example" } });
    expect(sameOrigin(proxied("https://ductila.example"))).toBe(true);
    expect(sameOrigin(proxied("http://localhost:3000"))).toBe(false);
    expect(sameOrigin(proxied("https://evil.example"))).toBe(false);
  });
});

describe("readJson", () => {
  const req = (text: string) => new Request("https://ductila.example/x", { method: "POST", body: text });
  it("parses JSON within the limit and refuses the rest", async () => {
    expect(await readJson(req('{"a":1}'), 100)).toEqual({ a: 1 });
    expect(await readJson(req("{"), 100)).toBeNull();
    expect(await readJson(req(JSON.stringify({ a: "x".repeat(200) })), 100)).toBeNull();
  });
});

describe("shortId", () => {
  it("makes ids of the asked length from an unambiguous alphabet, without repeats", () => {
    const ids = new Set(Array.from({ length: 2000 }, () => shortId(10)));
    expect(ids.size).toBe(2000);
    for (const id of ids) expect(id).toMatch(/^[a-km-np-zA-HJ-NP-Z2-9]{10}$/);
  });
});
