import { RESULTS } from "@strukt/lab";

/** The published summary of one Lab experiment, as data. */
export async function GET(_req: Request, { params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;
  if (!Object.hasOwn(RESULTS, id)) return new Response(JSON.stringify({ error: "unknownExperiment" }), { status: 404, headers: { "content-type": "application/json" } });
  return new Response(JSON.stringify(RESULTS[id as keyof typeof RESULTS], null, 1), { headers: { "content-type": "application/json", "cache-control": "public, max-age=3600" } });
}
