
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

/** Creates an account with a password, which also signs in. Returns the session cookie. */
export async function signIn(email: string): Promise<string> {
  const { auth } = await import("@/lib/server/auth");
  const made = await auth.handler(request("/api/auth/sign-up/email", "POST", { name: "Test", email, password: "test-password-1" }));
  const cookie = made.headers.getSetCookie().map((c) => c.split(";")[0]).join("; ");
  if (cookie === "") throw new Error(`creating the account answered ${made.status} without a session`);
  return cookie;
}

// Test code reads fields of JSON answers freely; each test asserts the shape it expects.
// eslint-disable-next-line @typescript-eslint/no-explicit-any
export const body = async (res: Response) => (await res.json()) as Record<string, any>;
