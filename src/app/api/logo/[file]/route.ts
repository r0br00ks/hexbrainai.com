import { readFileSync } from "node:fs";
import { dirname, join } from "node:path";

export const dynamic = "force-dynamic";

// Program logos fetched after the build (scripts/ingest.mjs logos). They live next to the database, on the data volume,
// so a deploy does not lose them. Logos shipped with the code are served from public/logos as before.
const dir = join(dirname(process.env.HEXBRAIN_DB || join(process.cwd(), "data", "hexbrain.db")), "logos");
const TYPES: Record<string, string> = { png: "image/png", jpg: "image/jpeg", gif: "image/gif", webp: "image/webp", svg: "image/svg+xml" };

export async function GET(_req: Request, ctx: { params: Promise<{ file: string }> }) {
  const { file } = await ctx.params;
  const m = /^[a-z0-9-]{1,120}\.(png|jpg|gif|webp|svg)$/.exec(file); // the names the importer writes, and nothing else
  if (!m) return new Response("Not found", { status: 404 });
  let body: Buffer;
  try { body = readFileSync(join(dir, file)); } catch { return new Response("Not found", { status: 404 }); }
  return new Response(new Uint8Array(body), {
    headers: {
      "Content-Type": TYPES[m[1]], "Cache-Control": "public, max-age=86400", "X-Content-Type-Options": "nosniff",
      // A logo is a third party's file: an SVG opened on its own must not run anything on this site.
      "Content-Security-Policy": "default-src 'none'; style-src 'unsafe-inline'; sandbox",
    },
  });
}
