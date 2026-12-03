import { describe, expect, it } from "vitest";
import { isLicensed, parseLicences } from "@/lib/server/embed";

const licences = parseLicences(JSON.stringify([
  { key: "acme-key-1234", domains: ["acme.example", "*.acme.example"] },
  { key: "solo-key-5678", domains: ["solo.example"] },
]));

describe("embed licences (ADR-017)", () => {
  it("unlocks white label for a known key on one of its domains", () => {
    expect(isLicensed(licences, "acme-key-1234", "https://acme.example/blog/post")).toBe(true);
    expect(isLicensed(licences, "acme-key-1234", "https://docs.acme.example/")).toBe(true);
    expect(isLicensed(licences, "acme-key-1234", "https://ACME.example:8443/")).toBe(true);
  });

  it("stays public for an unknown key, a missing key or a domain that is not on the list", () => {
    expect(isLicensed(licences, "wrong-key-0000", "https://acme.example/")).toBe(false);
    expect(isLicensed(licences, null, "https://acme.example/")).toBe(false);
    expect(isLicensed(licences, "", "https://acme.example/")).toBe(false);
    expect(isLicensed(licences, "acme-key-1234", "https://other.example/")).toBe(false);
    // One client's key does not work on another client's domain.
    expect(isLicensed(licences, "solo-key-5678", "https://acme.example/")).toBe(false);
  });

  it("is not fooled by look-alike domains", () => {
    for (const address of ["https://evilacme.example/", "https://acme.example.evil.test/", "https://evil.test/?x=acme.example", "https://evil.test/acme.example", "https://acme.example@evil.test/"]) {
      expect(isLicensed(licences, "acme-key-1234", address), address).toBe(false);
    }
    // A wildcard covers subdomains only; the bare domain needs its own entry.
    const wild = parseLicences(JSON.stringify([{ key: "wild-key-0001", domains: ["*.corp.example"] }]));
    expect(isLicensed(wild, "wild-key-0001", "https://a.corp.example/")).toBe(true);
    expect(isLicensed(wild, "wild-key-0001", "https://corp.example/")).toBe(false);
  });

  it("stays public when the browser does not say which page embeds the player", () => {
    for (const address of [null, undefined, "", "not an address", "about:blank"]) expect(isLicensed(licences, "acme-key-1234", address)).toBe(false);
  });

  it("drops malformed settings instead of unlocking anything", () => {
    expect(parseLicences(undefined)).toEqual([]);
    expect(parseLicences("")).toEqual([]);
    expect(parseLicences("{not json")).toEqual([]);
    expect(parseLicences(JSON.stringify({ key: "acme-key-1234", domains: ["acme.example"] }))).toEqual([]);
    expect(parseLicences(JSON.stringify([{ key: "short", domains: ["a.example"] }, { key: "no-domains-key", domains: [] }, { key: "bad-domain-key", domains: ["*", "https://a.example", "a.example/x", 7] }, null, "x"]))).toEqual([]);
  });
});
