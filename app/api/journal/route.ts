import { auth, clerkClient } from "@clerk/nextjs/server";
import { neon } from "@neondatabase/serverless";
const reply = (data: unknown, status = 200) =>
  Response.json(data, {
    status,
    headers: { "Cache-Control": "private, no-store" },
  });
async function journal(req: Request) {
  if (
    !process.env.DATABASE_URL ||
    !process.env.CLERK_SECRET_KEY ||
    !process.env.NEXT_PUBLIC_CLERK_PUBLISHABLE_KEY
  )
    return reply(null, 503);
  try {
    const { userId, sessionId } = await auth();
    if (!userId || !sessionId) return reply(null, 401);
    if (req.headers.get("x-forge-user") !== userId) return reply(null, 403);
    const sql = neon(process.env.DATABASE_URL);
    const setup = [
      sql`SET LOCAL ROLE forge_app`,
      sql`SELECT set_config('app.uid',${userId},true)`,
    ];
    if (req.method === "GET") {
      const results = await sql.transaction([
        ...setup,
        sql`SELECT revision::text,payload FROM journals WHERE owner=${userId}`,
      ]);
      return reply(results[2][0] || null);
    }
    if (req.headers.get("origin") !== new URL(req.url).origin)
      return reply(null, 403);
    if (req.method === "DELETE") {
      const client = await clerkClient();
      const session = await client.sessions.getSession(sessionId);
      if (session.status !== "active" || session.userId !== userId)
        return reply(null, 401);
      await sql.transaction([
        ...setup,
        sql`DELETE FROM journals WHERE owner=${userId}`,
      ]);
      await client.users.deleteUser(userId);
      return reply({ deleted: true });
    }
    const { revision, payload } = await req.json();
    if (
      !Number.isSafeInteger(revision) ||
      revision < 0 ||
      !Array.isArray(payload?.logs) ||
      !Array.isArray(payload.moves) ||
      !Array.isArray(payload.plans)
    )
      return reply(null, 400);
    const json = JSON.stringify(payload);
    if (json.length > 3000000) return reply(null, 413);
    const write =
      revision === 0
        ? sql`INSERT INTO journals(owner,payload,revision) VALUES(${userId},${json}::jsonb,1) ON CONFLICT DO NOTHING RETURNING revision`
        : sql`UPDATE journals SET payload=${json}::jsonb,revision=revision+1 WHERE owner=${userId} AND revision=${revision} RETURNING revision`;
    const rows = await sql.transaction([...setup, write]);
    return rows[2].length
      ? reply({ revision: revision + 1 })
      : reply(null, 409);
  } catch {
    return reply(null, 500);
  }
}
export { journal as GET, journal as PUT, journal as DELETE };
