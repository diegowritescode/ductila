import { describe, expect, it } from "vitest";
import { safeNext } from "@/lib/next-path";
import { body, request } from "./helpers.ts";

const post = async (path: string, data: unknown) => (await import("@/lib/server/auth")).auth.handler(request(`/api/auth${path}`, "POST", data));

describe("accounts with a password", () => {
  it("creates an account, signs in with the right password and refuses the wrong one", async () => {
    const made = await post("/sign-up/email", { name: "Eva", email: "eva@example.com", password: "long-enough-1" });
    expect(made.status).toBe(200);
    expect(made.headers.getSetCookie().join(";")).toContain("session_token");
    expect((await post("/sign-in/email", { email: "eva@example.com", password: "long-enough-1" })).status).toBe(200);
    const wrong = await post("/sign-in/email", { email: "eva@example.com", password: "something-else" });
    expect(wrong.status).toBe(401);
    expect((await body(wrong)).code).toBe("INVALID_EMAIL_OR_PASSWORD");
    // An address without an account gets the same answer: nothing says which addresses exist.
    const nobody = await post("/sign-in/email", { email: "nobody@example.com", password: "something-else" });
    expect(nobody.status).toBe(401);
    expect((await body(nobody)).code).toBe("INVALID_EMAIL_OR_PASSWORD");
  });

  it("refuses a short password and an address already taken", async () => {
    const short = await post("/sign-up/email", { name: "", email: "short@example.com", password: "1234567" });
    expect(short.status).toBe(400);
    expect((await body(short)).code).toBe("PASSWORD_TOO_SHORT");
    await post("/sign-up/email", { name: "Leo", email: "leo@example.com", password: "long-enough-1" });
    const again = await post("/sign-up/email", { name: "Leo", email: "leo@example.com", password: "long-enough-2" });
    expect(again.status).toBe(422);
    expect((await body(again)).code).toMatch(/^USER_ALREADY_EXISTS/);
  });

  it("never stores the password itself", async () => {
    const { pool } = await import("@/lib/server/db");
    await post("/sign-up/email", { name: "Sol", email: "sol@example.com", password: "a-secret-to-find" });
    const rows = await pool().query<{ password: string }>(`select a.password from account a join "user" u on u.id = a."userId" where u.email = $1`, ["sol@example.com"]);
    expect(rows.rows).toHaveLength(1);
    expect(rows.rows[0]!.password).not.toContain("a-secret-to-find");
  });
});

describe("safeNext", () => {
  it("accepts a path of this site and nothing else", () => {
    expect(safeNext("/es/play/saturation", "/es")).toBe("/es/play/saturation");
    expect(safeNext("/en", "/es")).toBe("/en");
    // A design shared in the fragment survives signing in.
    expect(safeNext("/es/play/saturation#d=XVF_NT8-Mw", "/es")).toBe("/es/play/saturation#d=XVF_NT8-Mw");
    // So does the place a shared link names (ADR-027), and no other query.
    expect(safeNext("/es/play/square-2017?ref=sysarmy", "/es")).toBe("/es/play/square-2017?ref=sysarmy");
    expect(safeNext("/es/play/square-2017?ref=sysarmy#d=XVF", "/es")).toBe("/es/play/square-2017?ref=sysarmy#d=XVF");
    for (const bad of ["https://evil.example/", "//evil.example", "/\\evil.example", "/es//evil.example", "/es/play/x?y=1", "/es/play/x?ref=Ana Perez", "/es/play/x?ref=a&y=1", "/es/play/x?ref=//evil", "/es/play/x#a b", "/es#<script>", "javascript:alert(1)", "", undefined, null]) expect(safeNext(bad, "/es"), String(bad)).toBe("/es");
  });
});
