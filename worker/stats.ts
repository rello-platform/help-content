/**
 * HelpStats (platform spec B-2, R-13, P-10): article views counted in a SQLite-backed Durable Object, keyed
 * (app, slug, ISO week). No Neon, no hub, no app database. One object per app (`idFromName(app)`); a Durable Object
 * runs one request at a time, so `n = n + 1` never loses a view.
 *
 * Internal routes, called only by the Worker through the binding (never reachable from the internet):
 *   POST /add?app=&week=&slug=     → 204, one more view
 *   GET  /top?app=&week=&limit=    → 200 [{ slug, views }], most views first, then slug A→Z
 *
 * A plain class (no `cloudflare:workers` import) so the Worker module still loads in Node for the direct-call tests.
 */

/** How many slugs `GET /<app>/stats.json` lists (R-13 "Popular this week"). */
export const TOP_N = 5;

/** ISO 8601 week of `d` in UTC, e.g. `2026-W50`. Weeks start Monday 00:00 UTC; week 1 holds the year's first Thursday. */
export function isoWeek(d: Date): string {
  const t = new Date(Date.UTC(d.getUTCFullYear(), d.getUTCMonth(), d.getUTCDate()));
  const day = t.getUTCDay() || 7; // Monday 1 … Sunday 7
  t.setUTCDate(t.getUTCDate() + 4 - day); // the Thursday of this week decides the year
  const year = t.getUTCFullYear();
  const week = Math.ceil(((t.getTime() - Date.UTC(year, 0, 1)) / 86_400_000 + 1) / 7);
  return `${year}-W${String(week).padStart(2, "0")}`;
}

export const WEEK = /^\d{4}-W(0[1-9]|[1-4]\d|5[0-3])$/;

/**
 * The slice of the Workers runtime this class uses, declared here (not from @cloudflare/workers-types globals) so the
 * module also type-checks in the Node test project, which imports isoWeek.
 */
interface SqlCursor<T> {
  toArray(): T[];
}
export interface StatsState {
  storage: { sql: { exec<T = Record<string, unknown>>(query: string, ...bindings: unknown[]): SqlCursor<T> } };
}

export interface TopRow {
  slug: string;
  views: number;
}

export class HelpStats {
  private readonly sql: StatsState["storage"]["sql"];

  constructor(state: StatsState, _env: unknown) {
    this.sql = state.storage.sql;
    this.sql.exec(
      "CREATE TABLE IF NOT EXISTS views (app TEXT NOT NULL, week TEXT NOT NULL, slug TEXT NOT NULL, n INTEGER NOT NULL, PRIMARY KEY (app, week, slug))",
    );
  }

  async fetch(req: Request): Promise<Response> {
    try {
      const u = new URL(req.url);
      const app = u.searchParams.get("app") ?? "";
      const week = u.searchParams.get("week") ?? "";
      if (app === "" || !WEEK.test(week)) return new Response("app and week are required", { status: 400 });
      if (u.pathname === "/add" && req.method === "POST") {
        const slug = u.searchParams.get("slug") ?? "";
        if (slug === "") return new Response("slug is required", { status: 400 });
        this.sql.exec("INSERT INTO views (app, week, slug, n) VALUES (?, ?, ?, 1) ON CONFLICT (app, week, slug) DO UPDATE SET n = n + 1", app, week, slug);
        return new Response(null, { status: 204 });
      }
      if (u.pathname === "/top" && req.method === "GET") {
        const limit = Number(u.searchParams.get("limit") ?? TOP_N);
        if (!Number.isInteger(limit) || limit < 1 || limit > 50) return new Response("limit must be 1–50", { status: 400 });
        const rows = this.sql
          .exec<{ slug: string; n: number }>("SELECT slug, n FROM views WHERE app = ? AND week = ? ORDER BY n DESC, slug ASC LIMIT ?", app, week, limit)
          .toArray()
          .map((r): TopRow => ({ slug: r.slug, views: r.n }));
        return Response.json(rows);
      }
      return new Response("not found", { status: 404 });
    } catch (err) {
      console.error(`help-content HelpStats: ${req.method} ${req.url} failed: ${err instanceof Error ? err.message : String(err)}`);
      return new Response("stats store error", { status: 500 });
    }
  }
}
