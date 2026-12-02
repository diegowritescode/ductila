import { toNextJsHandler } from "better-auth/next-js";
import { backendEnabled } from "@/lib/server/env";

const off = () => new Response(JSON.stringify({ error: "backendDisabled" }), { status: 503, headers: { "content-type": "application/json" } });

// The auth module opens a database pool, so it is loaded only when the backend is configured.
async function handlers() {
  const { auth } = await import("@/lib/server/auth");
  return toNextJsHandler(auth);
}

export async function GET(req: Request) { return backendEnabled ? (await handlers()).GET(req) : off(); }
export async function POST(req: Request) { return backendEnabled ? (await handlers()).POST(req) : off(); }
