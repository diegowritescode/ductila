import { vi } from "vitest";

/** What the mocked next/headers returns. Set `cookie` to act as a signed-in user; empty means signed out. */
export const state = { cookie: "", backendOff: false };

export const ORIGIN = "http://localhost:3000";

/** A request as the browser would send it from our own pages. Pass `origin: null` to leave the header out. */
export function request(path: string, method: string, body?: unknown, origin: string | null = ORIGIN): Request {
  const headers: Record<string, string> = { "content-type": "application/json" };
  if (origin !== null) headers.origin = origin;
  const init: RequestInit = { method, headers };
  if (body !== undefined) init.body = typeof body === "string" ? body : JSON.stringify(body);
  return new Request(ORIGIN + path, init);
}

/**
 * Signs in through the real flow: asks for a sign-in link, reads it from the server log
 * (no email provider is configured in tests) and opens it. Returns the session cookie.
 */
export async function signIn(email: string): Promise<string> {
  const { auth } = await import("@/lib/server/auth");
  const spy = vi.spyOn(console, "log").mockImplementation(() => undefined);
  let link: string | undefined;
  try {
    const asked = await auth.handler(request("/api/auth/sign-in/magic-link", "POST", { email, callbackURL: "/es" }));
    if (!asked.ok) throw new Error(`asking for a sign-in link answered ${asked.status}`);
    const line = spy.mock.calls.map((c) => String(c[0])).find((l) => l.includes(email));
    link = line?.slice(line.indexOf("http"));
  } finally {
    spy.mockRestore();
  }
  if (!link) throw new Error("no sign-in link was logged");
  const opened = await auth.handler(new Request(link));
  const cookie = opened.headers.getSetCookie().map((c) => c.split(";")[0]).join("; ");
  if (cookie === "") throw new Error(`opening the sign-in link answered ${opened.status} without a session`);
  return cookie;
}

// Test code reads fields of JSON answers freely; each test asserts the shape it expects.
// eslint-disable-next-line @typescript-eslint/no-explicit-any
export const body = async (res: Response) => (await res.json()) as Record<string, any>;
