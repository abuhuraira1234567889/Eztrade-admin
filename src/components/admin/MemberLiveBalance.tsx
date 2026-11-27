"use client";

import { useState } from "react";
import { toast } from "sonner";
import { Loader2, Wallet } from "lucide-react";
import { fetchMemberLiveBalance, type MemberBalanceResult } from "@/lib/admin-crons";

function money(v: number | null | undefined, currency = "USD"): string {
  if (v == null || !Number.isFinite(v)) return "-";
  try {
    return v.toLocaleString(undefined, { style: "currency", currency });
  } catch {
    return `${currency} ${v.toLocaleString(undefined, { maximumFractionDigits: 2 })}`;
  }
}

/**
 * Admin tool: fetch a member's LIVE balance. Reads their primary connected MT5
 * account; a member with no MT5 connected falls back to the TradeQuo feed mirror
 * (the source of record for TradeQuo members' balance and lots). Enter an email
 * or a user id.
 */
export function MemberLiveBalance() {
  const [target, setTarget] = useState("");
  const [loading, setLoading] = useState(false);
  const [result, setResult] = useState<MemberBalanceResult | null>(null);

  async function onFetch() {
    const t = target.trim();
    if (!t) {
      toast.error("Enter a member email or user id.");
      return;
    }
    setLoading(true);
    setResult(null);
    try {
      const res = await fetchMemberLiveBalance(t);
      if (!res.ok || !res.result) {
        toast.error(res.error ?? "Could not fetch balance.");
        return;
      }
      setResult(res.result);
    } catch (e) {
      toast.error((e as { message?: string })?.message ?? "Request failed.");
    } finally {
      setLoading(false);
    }
  }

  const fromFeed = result?.source === "tradequo";

  return (
    <div className="rounded-xl border border-border bg-surface p-4">
      <h3 className="font-display font-bold text-sm">Member live balance</h3>
      <p className="mt-1 text-[11px] leading-relaxed text-muted-foreground">
        Fetches the member's live balance from their primary connected MT5 account, runs a full trades/lots
        sync across their connected accounts, then refreshes their rank/access status off it (same as the
        member Refresh status button, admin-forced, no cooldown). TradeQuo members have no MT5 to read -
        for them it refreshes the TradeQuo feed mirror instead, which is where their balance and lots live.
      </p>

      <div className="mt-3 flex flex-col gap-2 sm:flex-row">
        <input
          type="text"
          value={target}
          onChange={(e) => setTarget(e.target.value)}
          onKeyDown={(e) => {
            if (e.key === "Enter" && !loading) void onFetch();
          }}
          placeholder="member email or user id"
          className="flex-1 rounded-md border border-border bg-surface-soft px-3 py-2 text-sm text-foreground placeholder:text-muted-foreground/60 focus:border-purple/50 focus:outline-none"
        />
        <button
          type="button"
          onClick={() => void onFetch()}
          disabled={loading}
          className="inline-flex items-center justify-center gap-1.5 rounded-md border border-border px-3 py-2 text-xs font-semibold text-foreground transition hover:border-purple/50 disabled:opacity-60"
        >
          {loading ? <Loader2 className="h-3.5 w-3.5 animate-spin" /> : <Wallet className="h-3.5 w-3.5" />}
          Fetch balance
        </button>
      </div>

      {result && (
        <div className="mt-3 rounded-lg border border-border bg-surface-soft p-3 text-xs">
          <div className="flex flex-wrap items-center gap-2">
            <span className="font-semibold text-foreground break-all">{result.email}</span>
            <span
              className={`rounded px-1.5 py-0.5 text-[10px] font-semibold uppercase ${
                fromFeed
                  ? "bg-purple/10 text-purple"
                  : "bg-muted text-muted-foreground"
              }`}
            >
              {fromFeed ? "TradeQuo feed" : "Live MT5"}
            </span>
          </div>
          <div className="mt-2 grid grid-cols-2 gap-x-4 gap-y-1 tabular-nums sm:grid-cols-3">
            <div>
              <div className="text-[10px] uppercase text-muted-foreground/70">
                {fromFeed ? "Qualifying balance" : "Balance"}
              </div>
              <div className="font-semibold text-foreground">{money(result.balance, result.currency)}</div>
            </div>
            <div>
              <div className="text-[10px] uppercase text-muted-foreground/70">
                {fromFeed ? "30d lots" : "Equity"}
              </div>
              <div className="text-foreground">
                {fromFeed
                  ? (result.eligibleLots30d ?? 0).toLocaleString(undefined, { maximumFractionDigits: 2 })
                  : money(result.equity, result.currency)}
              </div>
            </div>
            <div>
              <div className="text-[10px] uppercase text-muted-foreground/70">
                {fromFeed ? "TradeQuo account" : "MT login"}
              </div>
              <div className="text-foreground break-all">
                {fromFeed
                  ? (result.tradequoAccounts?.length ? result.tradequoAccounts.join(", ") : "-")
                  : (result.login ?? "-")}
              </div>
            </div>
          </div>
          <div className="mt-2 space-y-1 text-[11px]">
            <div>
              {result.statusRefreshed ? (
                <span className="text-green-600 dark:text-green-400">Rank/access status refreshed.</span>
              ) : (
                <span className="text-amber-600 dark:text-amber-400">
                  Balance fetched, but the status refresh didn't complete.
                </span>
              )}
            </div>
            {result.tradesSynced != null && (
              <div className="text-muted-foreground">
                Trades/lots synced: {result.tradesSynced} updated
                {result.accountsSynced != null ? ` across ${result.accountsSynced} account${result.accountsSynced === 1 ? "" : "s"}` : ""}.
              </div>
            )}
            {fromFeed && (
              <div className="text-muted-foreground">
                Summed over {result.accountsCounted ?? 0} active TradeQuo account
                {result.accountsCounted === 1 ? "" : "s"}
                {result.clientIds?.length ? ` (${result.clientIds.join(", ")})` : ""}
                {result.feedSyncedAt ? `, feed synced ${new Date(result.feedSyncedAt).toLocaleString()}` : ""}.
                No MT5 connection is involved.
              </div>
            )}
            {/* MT5 figure for a member who is RANKED off the feed: say so, or
                the Journal account's balance reads as their standing. */}
            {!fromFeed && result.qualifyingBalance != null && (
              <div className="text-amber-600 dark:text-amber-400">
                This member is ranked from the TradeQuo feed: their qualifying balance is{" "}
                {money(result.qualifyingBalance)}. The MT5 balance above is their Journal account only.
              </div>
            )}
          </div>
        </div>
      )}
    </div>
  );
}
