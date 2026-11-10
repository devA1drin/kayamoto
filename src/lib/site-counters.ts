export interface SiteCounts { unique_visitors: number; visitors_today: number; accounts_created: number; day: string; tracking_since: string }
export interface VisitorStore { getItem: (key: string) => string | null; setItem: (key: string, value: string) => void }
export const VISITOR_KEY = "kaya:visitor:v1";
const uuid = /^[0-9a-f]{8}-[0-9a-f]{4}-4[0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$/;
export function manilaDay(now: Date): string {
  const parts = new Intl.DateTimeFormat("en-CA", { timeZone: "Asia/Manila", year: "numeric", month: "2-digit", day: "2-digit" }).formatToParts(now);
  return ["year", "month", "day"].map(type => parts.find(p => p.type === type)!.value).join("-");
}
export async function visitorHash(id: string, cryptoApi: Crypto): Promise<string> {
  const hash = await cryptoApi.subtle.digest("SHA-256", new TextEncoder().encode(`kayamoto:visitor:v1:${id}`));
  return Array.from(new Uint8Array(hash), n => n.toString(16).padStart(2, "0")).join("");
}
export function parseSiteCounts(raw: unknown): SiteCounts {
  if (!raw || typeof raw !== "object") throw new Error("Counters unavailable");
  const data = raw as Record<string, unknown>;
  for (const key of ["unique_visitors", "visitors_today", "accounts_created"]) {
    if (typeof data[key] !== "number" || !Number.isSafeInteger(data[key]) || (data[key] as number) < 0) throw new Error("Counters unavailable");
  }
  for (const key of ["day", "tracking_since"]) if (typeof data[key] !== "string" || !/^\d{4}-\d{2}-\d{2}$/.test(data[key] as string)) throw new Error("Counters unavailable");
  return { unique_visitors: data.unique_visitors as number, visitors_today: data.visitors_today as number, accounts_created: data.accounts_created as number, day: data.day as string, tracking_since: data.tracking_since as string };
}
export async function loadSiteCounts({ url, key, storage, cryptoApi, now = new Date(), fetcher = fetch }: {
  url: string; key: string; storage: VisitorStore | null; cryptoApi: Crypto; now?: Date; fetcher?: typeof fetch;
}): Promise<SiteCounts> {
  const rpc = async (name: string, body: object) => {
    // Intentionally anonymous: never attach an account session, email, route or visitor's raw ID.
    const response = await fetcher(`${url}/rest/v1/rpc/${name}`, { method: "POST", headers: { apikey: key, "Content-Type": "application/json" }, body: JSON.stringify(body), credentials: "omit", referrerPolicy: "no-referrer", signal: AbortSignal.timeout(8000), cache: "no-store" });
    if (!response.ok) throw new Error("Counters unavailable");
    return response.json();
  };
  try {
    if (storage && cryptoApi?.randomUUID && cryptoApi.subtle) {
      const saved = storage.getItem(VISITOR_KEY);
      let visitor: { id: string; sentDay?: string };
      try { visitor = saved ? JSON.parse(saved) : {}; } catch { visitor = { id: "" }; }
      if (!visitor || typeof visitor.id !== "string" || !uuid.test(visitor.id)) visitor = { id: cryptoApi.randomUUID() };
      storage.setItem(VISITOR_KEY, JSON.stringify(visitor));
      const day = manilaDay(now);
      if (visitor.sentDay !== day) {
        await rpc("record_site_visit", { p_visitor_hash: await visitorHash(visitor.id, cryptoApi) });
        storage.setItem(VISITOR_KEY, JSON.stringify({ id: visitor.id, sentDay: day }));
      }
    }
  } catch { /* Storage/tracking failures do not fabricate numbers or block the study site. */ }
  return parseSiteCounts(await rpc("get_site_counters", {}));
}
