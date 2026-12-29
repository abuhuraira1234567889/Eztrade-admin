import { useEffect, useState, type ReactNode } from "react";
import { Link } from "react-router-dom";
import { ChevronLeft, ChevronRight, Search } from "lucide-react";
import { getApi } from "@/services/api";
import { cn } from "@/lib/utils";

type Day = { date: string; active: number; joined: number };
type Stats = {
  days: number;
  today: string;
  members: number;
  online: number;
  dau: number;
  dauYesterday: number;
  wau: number;
  wauPrev: number;
  mau: number;
  mauPrev: number;
  avgDau: number;
  avgDau30: number;
  newInRange: number;
  inactive: number;
  never: number;
  firstDay: string | null;
  daily: Day[];
  retention: { week: string; size: number; back: (number | null)[] }[];
};
type Member = {
  id: string;
  email: string | null;
  name: string | null;
  country: string | null;
  joinedAt: string | null;
  lastDay: string | null;
  lastSeenAt: string | null;
  activeDays30: number;
};
type MemberPage = { total: number; members: Member[] };

const PAGE_SIZE = 25;
const FILTERS = [
  ["all", "Everyone"],
  ["online", "Online now"],
  ["today", "Today"],
  ["7d", "Last 7 days"],
  ["30d", "Last 30 days"],
  ["inactive", "Gone 30+ days"],
  ["never", "Never active"],
] as const;

const num = (n: number) => n.toLocaleString("en-US");
const pct = (part: number, whole: number) => (whole > 0 ? `${Math.round((part / whole) * 100)}%` : "-");
/** Calendar days come as YYYY-MM-DD in UTC; read them as UTC so they never shift. */
const day = (d: string, opts: Intl.DateTimeFormatOptions = { day: "numeric", month: "short" }) =>
  new Date(`${d}T00:00:00Z`).toLocaleDateString("en-GB", { ...opts, timeZone: "UTC" });

/** "Online now" / "25 min ago" / "3 h ago" from an exact time, else the day only. */
export function lastActiveLabel(m: Pick<Member, "lastSeenAt" | "lastDay">, today: string, now = Date.now()): string {
  if (!m.lastDay) return "Never";
  if (m.lastSeenAt) {
    const min = Math.floor((now - Date.parse(m.lastSeenAt)) / 60_000);
    if (min < 10) return "Online now";
    if (min < 60) return `${min} min ago`;
    if (min < 1440) return `${Math.floor(min / 60)} h ago`;
  }
  const ago = Math.round((Date.parse(today) - Date.parse(m.lastDay)) / 86_400_000);
  return ago <= 0 ? "Today" : ago === 1 ? "Yesterday" : ago < 30 ? `${ago} days ago` : day(m.lastDay, { day: "numeric", month: "short", year: "numeric" });
}

/** "+12% vs the 7 days before" */
export function changeLabel(now: number, before: number, versus: string): string {
  if (!before) return `None in ${versus}`;
  const c = Math.round(((now - before) / before) * 100);
  return `${c > 0 ? "+" : ""}${c}% vs ${versus}`;
}

/** The smallest 1/2/5 step at or above the highest bar, so the scale reads cleanly. */
export function niceMax(v: number): number {
  if (v <= 4) return 4;
  const p = 10 ** Math.floor(Math.log10(v));
  return [1, 2, 4, 5, 10].map((m) => m * p).find((m) => m >= v)!;
}

function Stat({ label, value, sub, live }: { label: string; value: string; sub: string; live?: boolean }) {
  return (
    <div className="rounded-xl border border-border bg-surface p-4">
      <div className="flex items-center gap-1.5 text-xs font-semibold text-muted-foreground">
        {live && <span className="h-2 w-2 rounded-full bg-green" aria-hidden />}
        {label}
      </div>
      <div className="mt-1 text-2xl font-display font-bold tabular-nums text-foreground">{value}</div>
      <div className="mt-1 text-xs text-muted-foreground">{sub}</div>
    </div>
  );
}

function Card({ title, note, children }: { title: string; note: string; children: ReactNode }) {
  return (
    <div className="min-w-0 rounded-xl border border-border bg-surface p-4">
      <h3 className="text-sm font-bold text-foreground">{title}</h3>
      <p className="mb-4 mt-0.5 text-xs text-muted-foreground">{note}</p>
      {children}
    </div>
  );
}

function Bars({ data, value, unit, today, height }: { data: Day[]; value: "active" | "joined"; unit: string; today: string; height: number }) {
  const [at, setAt] = useState<number | null>(null);
  const max = niceMax(Math.max(0, ...data.map((d) => d[value])));
  const hit = at == null ? null : data[at];
  const ticks = data.length > 1 ? [0, Math.floor((data.length - 1) / 2), data.length - 1] : [0];
  return (
    <div>
      <div className="flex gap-2">
        <div className="flex w-8 shrink-0 flex-col justify-between text-right text-[11px] leading-none tabular-nums text-muted-foreground" aria-hidden>
          <span>{num(max)}</span>
          <span>{num(max / 2)}</span>
          <span>0</span>
        </div>
        <div
          className="relative min-w-0 flex-1 border-b border-border"
          style={{ height }}
          role="img"
          aria-label={`${unit} per day, ${day(data[0]!.date)} to ${day(data[data.length - 1]!.date)}. The table below the charts lists every day.`}
          onPointerLeave={() => setAt(null)}
          onPointerMove={(e) => {
            const r = e.currentTarget.getBoundingClientRect();
            setAt(Math.min(data.length - 1, Math.max(0, Math.floor(((e.clientX - r.left) / r.width) * data.length))));
          }}
        >
          <div className="pointer-events-none absolute inset-x-0 top-0 border-t border-border opacity-50" />
          <div className="pointer-events-none absolute inset-x-0 top-1/2 border-t border-border opacity-50" />
          <div className="absolute inset-0 flex items-end">
            {data.map((d, i) => (
              <div key={d.date} className="flex h-full min-w-0 flex-1 items-end justify-center" style={{ paddingInline: data.length > 120 ? 0 : 1 }}>
                <div
                  className={cn("w-full max-w-6 rounded-t bg-purple", at != null && at !== i && "opacity-40")}
                  style={{ height: `${(d[value] / max) * 100}%`, minHeight: d[value] ? 2 : 0 }}
                />
              </div>
            ))}
          </div>
          {hit && (
            <div
              className="pointer-events-none absolute -top-2 z-10 whitespace-nowrap rounded-lg border border-border bg-background px-2.5 py-1.5 text-xs shadow-lg"
              style={at! < data.length / 2 ? { left: `${((at! + 1) / data.length) * 100}%` } : { right: `${(1 - at! / data.length) * 100}%` }}
            >
              <div className="font-bold tabular-nums text-foreground">
                {num(hit[value])} {unit}
              </div>
              <div className="text-muted-foreground">
                {day(hit.date, { weekday: "short", day: "numeric", month: "short" })}
                {hit.date === today && " (so far)"}
              </div>
            </div>
          )}
        </div>
      </div>
      <div className="ml-10 mt-1.5 flex justify-between text-[11px] text-muted-foreground" aria-hidden>
        {ticks.map((i) => (
          <span key={i}>{day(data[i]!.date)}</span>
        ))}
      </div>
    </div>
  );
}

function MemberList({ today }: { today: string }) {
  const [filter, setFilter] = useState<string>("all");
  const [text, setText] = useState("");
  const [search, setSearch] = useState("");
  const [page, setPage] = useState(1);
  const [data, setData] = useState<MemberPage | null>(null);
  const [failed, setFailed] = useState(false);
  const [tick, setTick] = useState(0);

  useEffect(() => {
    const t = window.setTimeout(() => {
      setSearch(text.trim());
      setPage(1);
    }, 300);
    return () => window.clearTimeout(t);
  }, [text]);

  useEffect(() => {
    let alive = true;
    setFailed(false);
    getApi<MemberPage>("/api/admin/activity/members", { filter, search, page: String(page) })
      .then((d) => alive && setData(d))
      .catch(() => alive && setFailed(true));
    return () => {
      alive = false;
    };
  }, [filter, search, page, tick]);

  const pages = Math.max(1, Math.ceil((data?.total ?? 0) / PAGE_SIZE));
  return (
    <Card title="Last active members" note="Most recent first. Staff accounts are left out.">
      <div className="mb-3 flex flex-wrap items-center gap-2">
        {FILTERS.map(([key, label]) => (
          <button
            key={key}
            type="button"
            aria-pressed={filter === key}
            onClick={() => {
              setFilter(key);
              setPage(1);
            }}
            className={cn(
              "rounded-lg border px-3 py-1.5 text-xs font-semibold transition",
              filter === key ? "border-purple bg-purple text-white" : "border-border bg-surface text-secondary-foreground hover:border-purple/50",
            )}
          >
            {label}
          </button>
        ))}
        <label className="relative w-full sm:ml-auto sm:w-60">
          <span className="sr-only">Search members</span>
          <Search className="absolute left-3 top-1/2 h-3.5 w-3.5 -translate-y-1/2 text-muted-foreground" aria-hidden />
          <input
            type="search"
            value={text}
            onChange={(e) => setText(e.target.value)}
            placeholder="Name or email"
            className="w-full rounded-lg border border-border bg-background py-1.5 pl-8 pr-3 text-sm text-foreground placeholder:text-muted-foreground"
          />
        </label>
      </div>

      {failed ? (
        <p className="py-8 text-center text-sm text-muted-foreground">
          Couldn&apos;t load the members.{" "}
          <button type="button" onClick={() => setTick((n) => n + 1)} className="font-semibold text-purple underline">
            Try again
          </button>
        </p>
      ) : !data ? (
        <p className="py-8 text-center text-sm text-muted-foreground">Loading members…</p>
      ) : !data.members.length ? (
        <p className="py-8 text-center text-sm text-muted-foreground">No members match.</p>
      ) : (
        <div className="overflow-x-auto">
          <table className="w-full text-left text-sm">
            <thead>
              <tr className="border-b border-border text-xs text-muted-foreground">
                <th className="py-2 pr-4 font-semibold">Member</th>
                <th className="whitespace-nowrap py-2 pr-4 font-semibold">Last active</th>
                <th className="whitespace-nowrap py-2 pr-4 text-right font-semibold">Active days (30)</th>
                <th className="hidden py-2 pr-4 font-semibold md:table-cell">Country</th>
                <th className="hidden py-2 font-semibold md:table-cell">Joined</th>
              </tr>
            </thead>
            <tbody>
              {data.members.map((m) => {
                const label = lastActiveLabel(m, today);
                return (
                  <tr key={m.id} className="border-b border-border last:border-0">
                    <td className="max-w-[12rem] py-2.5 pr-4 sm:max-w-xs">
                      <Link to={`/admin/users/${m.id}`} className="block truncate font-semibold text-foreground hover:text-purple">
                        {m.name ?? m.email ?? "No name"}
                      </Link>
                      {m.name && <div className="truncate text-xs text-muted-foreground">{m.email}</div>}
                    </td>
                    <td className="whitespace-nowrap py-2.5 pr-4 text-foreground" title={m.lastSeenAt ? new Date(m.lastSeenAt).toLocaleString() : undefined}>
                      <span className="inline-flex items-center gap-1.5">
                        {label === "Online now" && <span className="h-2 w-2 rounded-full bg-green" aria-hidden />}
                        {label}
                      </span>
                    </td>
                    <td className="py-2.5 pr-4 text-right tabular-nums text-foreground">{m.activeDays30}</td>
                    <td className="hidden py-2.5 pr-4 text-muted-foreground md:table-cell">{m.country ?? "-"}</td>
                    <td className="hidden whitespace-nowrap py-2.5 text-muted-foreground md:table-cell">
                      {m.joinedAt ? day(m.joinedAt.slice(0, 10), { day: "numeric", month: "short", year: "numeric" }) : "-"}
                    </td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        </div>
      )}

      {data && !failed && data.total > PAGE_SIZE && (
        <div className="mt-3 flex items-center justify-between text-xs text-muted-foreground">
          <span className="tabular-nums">
            {num((page - 1) * PAGE_SIZE + 1)} to {num(Math.min(page * PAGE_SIZE, data.total))} of {num(data.total)}
          </span>
          <div className="flex gap-2">
            <button type="button" aria-label="Previous page" disabled={page <= 1} onClick={() => setPage(page - 1)} className="rounded-lg border border-border p-1.5 disabled:opacity-40">
              <ChevronLeft className="h-4 w-4" />
            </button>
            <button type="button" aria-label="Next page" disabled={page >= pages} onClick={() => setPage(page + 1)} className="rounded-lg border border-border p-1.5 disabled:opacity-40">
              <ChevronRight className="h-4 w-4" />
            </button>
          </div>
        </div>
      )}
    </Card>
  );
}

/** Who uses the app, how often, and who stopped. `range` is the page's 7d / 30d / 90d / all. */
export function MemberActivity({ range }: { range?: string }) {
  const days = range === "all" ? 365 : [7, 30, 90].find((d) => `${d}d` === range) ?? 30;
  const [s, setStats] = useState<Stats | null>(null);
  const [failed, setFailed] = useState(false);
  const [tick, setTick] = useState(0);

  useEffect(() => {
    let alive = true;
    const load = () =>
      getApi<Stats>("/api/admin/activity/stats", { range: String(days) })
        .then((d) => {
          if (!alive) return;
          setStats(d);
          setFailed(false);
        })
        .catch(() => alive && setFailed(true));
    void load();
    // Keeps "Online now" honest while the page stays open.
    const t = window.setInterval(() => document.visibilityState === "visible" && void load(), 60_000);
    return () => {
      alive = false;
      window.clearInterval(t);
    };
  }, [days, tick]);

  if (!s) {
    return (
      <div className="mb-8 rounded-xl border border-border bg-surface p-8 text-center text-sm text-muted-foreground">
        {failed ? (
          <>
            Couldn&apos;t load member activity.{" "}
            <button type="button" onClick={() => setTick((n) => n + 1)} className="font-semibold text-purple underline">
              Try again
            </button>
          </>
        ) : (
          "Loading member activity…"
        )}
      </div>
    );
  }

  const span = `last ${s.days} days`;
  return (
    <section className="mb-8 space-y-4" aria-label="Member activity">
      <div className="grid grid-cols-2 gap-3 lg:grid-cols-4">
        <Stat live label="Online now" value={num(s.online)} sub="App open in the last 10 minutes" />
        <Stat label="Active today" value={num(s.dau)} sub={`${num(s.dauYesterday)} yesterday, full day`} />
        <Stat label="Active in 7 days" value={num(s.wau)} sub={changeLabel(s.wau, s.wauPrev, "the 7 days before")} />
        <Stat label="Active in 30 days" value={num(s.mau)} sub={changeLabel(s.mau, s.mauPrev, "the 30 days before")} />
        <Stat label="Average per day" value={num(Number(s.avgDau))} sub={`Active members, ${span}`} />
        <Stat label="Daily habit" value={pct(Number(s.avgDau30), s.mau)} sub="Of monthly members, active on a typical day" />
        <Stat label="Gone 30+ days" value={num(s.inactive)} sub={`${pct(s.inactive, s.members)} of ${num(s.members)} members`} />
        <Stat label="Never active" value={num(s.never)} sub="Signed up, never opened the app" />
      </div>

      <div className="grid gap-4 lg:grid-cols-3">
        <div className="min-w-0 lg:col-span-2">
          <Card title="Daily active members" note={`Members who opened the app each day, ${span}. Today is still counting.`}>
            <Bars data={s.daily} value="active" unit="active" today={s.today} height={180} />
          </Card>
        </div>
        <Card title="New members" note={`${num(s.newInRange)} joined in the ${span}.`}>
          <Bars data={s.daily} value="joined" unit="joined" today={s.today} height={180} />
        </Card>
      </div>

      <details className="rounded-xl border border-border bg-surface p-4 text-sm">
        <summary className="cursor-pointer font-semibold text-foreground">Show every day as a table</summary>
        <div className="mt-3 max-h-72 overflow-auto">
          <table className="w-full max-w-md text-left">
            <thead>
              <tr className="text-xs text-muted-foreground">
                <th className="py-1.5 pr-4 font-semibold">Day</th>
                <th className="py-1.5 pr-4 text-right font-semibold">Active</th>
                <th className="py-1.5 text-right font-semibold">Joined</th>
              </tr>
            </thead>
            <tbody>
              {[...s.daily].reverse().map((d) => (
                <tr key={d.date} className="border-t border-border tabular-nums">
                  <td className="py-1.5 pr-4">{day(d.date, { weekday: "short", day: "numeric", month: "short", year: "numeric" })}</td>
                  <td className="py-1.5 pr-4 text-right">{num(d.active)}</td>
                  <td className="py-1.5 text-right">{num(d.joined)}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </details>

      <Card title="Do new members come back?" note="Of the members who joined in a week, how many opened the app again 1 to 4 weeks after joining.">
        {s.retention.length === 0 ? (
          <p className="text-sm text-muted-foreground">No new members in the last 8 full weeks.</p>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full text-left text-sm">
              <thead>
                <tr className="border-b border-border text-xs text-muted-foreground">
                  <th className="whitespace-nowrap py-2 pr-4 font-semibold">Joined, week of</th>
                  <th className="py-2 pr-4 text-right font-semibold">Members</th>
                  {[1, 2, 3, 4].map((w) => (
                    <th key={w} className="whitespace-nowrap py-2 pr-4 text-right font-semibold">
                      Week {w}
                    </th>
                  ))}
                </tr>
              </thead>
              <tbody>
                {s.retention.map((r) => (
                  <tr key={r.week} className="border-b border-border tabular-nums last:border-0">
                    <td className="whitespace-nowrap py-2 pr-4">{day(r.week)}</td>
                    <td className="py-2 pr-4 text-right">{num(r.size)}</td>
                    {r.back.map((n, i) => (
                      <td key={i} className="py-2 pr-4 text-right" title={n == null ? "Too early to tell" : `${num(n)} of ${num(r.size)}`}>
                        {n == null ? <span className="text-muted-foreground">-</span> : pct(n, r.size)}
                      </td>
                    ))}
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </Card>

      <MemberList today={s.today} />
      <p className="text-xs text-muted-foreground">
        Days are counted in UTC and staff are left out.{s.firstDay && ` Activity is recorded since ${day(s.firstDay, { day: "numeric", month: "long", year: "numeric" })}.`} Exact
        times start from the day this page was added; before that only the day is known.
      </p>
    </section>
  );
}
