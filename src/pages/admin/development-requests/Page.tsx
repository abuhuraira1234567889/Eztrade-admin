"use client";

import { isAxiosError } from "axios";
import { useEffect, useRef } from "react";
import { useTranslation } from "react-i18next";
import { getApi, postApi } from "@/services/api";
import "@/vendor/blockmob-panel.js";

type Panel = HTMLElement & { request?: (path: string, body?: unknown) => Promise<unknown> };

/** Our API adds the Blockmob key and lets only a super_admin through (backend modules/blockmob-requests). */
async function request(path: string, body?: unknown) {
  try {
    return await (body ? postApi("/api/admin/blockmob" + path, body) : getApi("/api/admin/blockmob" + path));
  } catch (e) {
    const data = isAxiosError(e) ? (e.response?.data as { message?: string; error?: string } | undefined) : undefined;
    throw new Error(data?.message ?? data?.error ?? "That didn't work. Try again.");
  }
}

/** Ask Blockmob for work, accept quotes, follow progress and pay. super_admin only. */
export default function DevelopmentRequestsPage() {
  const { t } = useTranslation("nav");
  const host = useRef<HTMLDivElement>(null);

  useEffect(() => {
    // made by hand, because `request` has to be there before the panel is on the page
    const panel: Panel = document.createElement("blockmob-requests");
    panel.request = request;
    panel.style.setProperty("--bm-accent", "var(--color-purple)");
    panel.style.setProperty("--bm-on-accent", "#111"); // white is too faint on this brand colour
    panel.style.setProperty("--bm-dialog", "rgb(var(--surface))");
    host.current?.append(panel);
    return () => panel.remove();
  }, []);

  return (
    <div className="space-y-6">
      <header>
        <h1 className="font-display text-2xl font-semibold">{t("admin.developmentRequests")}</h1>
        <p className="text-sm text-muted-foreground mt-1">{t("admin.developmentRequestsDesc")}</p>
      </header>
      <div ref={host} />
    </div>
  );
}
