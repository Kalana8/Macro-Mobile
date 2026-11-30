/** NEXT_PUBLIC_DASHBOARD_URL ("https://admin.example.com"), if set and valid. */
export function publicDashboardUrl(): string | null {
  const v = (process.env.NEXT_PUBLIC_DASHBOARD_URL ?? "").trim().replace(/\/+$/, "");
  return /^https?:\/\/[^/\s]+$/.test(v) ? v : null;
}

/** Where induction links point, in the browser: the public address, or this page's own. */
export function linkOrigin(): string {
  return publicDashboardUrl() ?? (typeof window === "undefined" ? "" : window.location.origin);
}
