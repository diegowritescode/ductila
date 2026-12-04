import { describe, expect, it } from "vitest";
import { body, request, state } from "./helpers.ts";

// Without a database the app must still run: every route answers, and none opens a connection.
state.backendOff = true;
delete process.env.DATABASE_URL;
delete process.env.BETTER_AUTH_SECRET;

describe("with accounts turned off", () => {
  it("answers 503 on the account routes", async () => {
    const progress = await import("@/app/api/progress/route");
    const replays = await import("@/app/api/replays/route");
    const auth = await import("@/app/api/auth/[...all]/route");
    expect((await progress.GET()).status).toBe(503);
    expect((await progress.PUT(request("/api/progress", "PUT", {}))).status).toBe(503);
    expect((await replays.POST(request("/api/replays", "POST", {}))).status).toBe(503);
    const events = await import("@/app/api/events/route");
    expect((await events.POST(request("/api/events", "POST", {}))).status).toBe(503);
    expect((await events.DELETE(request("/api/events", "DELETE", {}))).status).toBe(503);
    expect((await auth.GET(request("/api/auth/get-session", "GET"))).status).toBe(503);
    expect((await auth.POST(request("/api/auth/sign-in/email", "POST", { email: "a@example.com", password: "whatever-1" }))).status).toBe(503);
  });

  it("reports health as fine, with accounts off", async () => {
    const { GET } = await import("@/app/api/health/route");
    const res = await GET();
    expect(res.status).toBe(200);
    expect(await body(res)).toEqual({ ok: true, accounts: false });
  });
});
