import { describe, expect, it, vi } from "vitest";
import { loadSiteCounts, manilaDay, parseSiteCounts, visitorHash, VISITOR_KEY } from "../src/lib/site-counters";
const counts = { unique_visitors: 12, visitors_today: 3, accounts_created: 2, day: "2026-11-10", tracking_since: "2026-11-10" };
const id = "12345678-1234-4234-8234-123456789abc";
function setup() {
  const values = new Map<string, string>();
  const storage = { getItem: vi.fn((key: string) => values.get(key) ?? null), setItem: vi.fn((key: string, value: string) => { values.set(key, value); }) };
  const fetcher = vi.fn<typeof fetch>().mockImplementation(async url => new Response(JSON.stringify(String(url).endsWith("get_site_counters") ? counts : true), { status: 200 }));
  const options = { url: "https://example.supabase.co", key: "public-test-key", storage, cryptoApi: globalThis.crypto, fetcher, now: new Date("2026-11-10T01:00:00Z") };
  return { values, storage, fetcher, options };
}
describe("anonymous visitor statistics", () => {
  it("uses Manila's day, including its UTC midnight boundary", () => {
    expect(manilaDay(new Date("2026-11-09T15:59:59Z"))).toBe("2026-11-09");
    expect(manilaDay(new Date("2026-11-09T16:00:00Z"))).toBe("2026-11-10");
  });
  it("uses a stable, namespaced SHA-256 hash, never the raw random ID", async () => {
    const hash = await visitorHash(id, globalThis.crypto);
    expect(hash).toMatch(/^[a-f0-9]{64}$/);
    expect(hash).toBe(await visitorHash(id, globalThis.crypto));
    expect(hash).not.toBe(await visitorHash("other", globalThis.crypto));
  });
  it("creates an ID once and records only once per browser per day", async () => {
    const { values, fetcher, options } = setup();
    await expect(loadSiteCounts(options)).resolves.toEqual(counts);
    const saved = JSON.parse(values.get(VISITOR_KEY)!);
    expect(saved.id).toMatch(/^[0-9a-f-]{36}$/); expect(saved.sentDay).toBe("2026-11-10");
    await loadSiteCounts(options);
    expect(fetcher.mock.calls.filter(([url]) => String(url).endsWith("record_site_visit"))).toHaveLength(1);
    expect(fetcher.mock.calls.filter(([url]) => String(url).endsWith("get_site_counters"))).toHaveLength(2);
    const write = fetcher.mock.calls[0][1]!;
    expect(JSON.parse(write.body as string)).toEqual({ p_visitor_hash: expect.stringMatching(/^[a-f0-9]{64}$/) });
    expect(write.body).not.toContain(saved.id);
    expect(write.headers).not.toHaveProperty("Authorization");
    expect(write.credentials).toBe("omit"); expect(write.referrerPolicy).toBe("no-referrer");
  });
  it("records the next day under the same anonymous hash", async () => {
    const { fetcher, options } = setup();
    await loadSiteCounts(options); await loadSiteCounts({ ...options, now: new Date("2026-11-11T01:00:00Z") });
    const writes = fetcher.mock.calls.filter(([url]) => String(url).endsWith("record_site_visit"));
    expect(writes).toHaveLength(2); expect(writes[0][1]!.body).toBe(writes[1][1]!.body);
  });
  it.each(["broken-json", "null", "[]", "42", '{"id":"not-a-uuid"}'])("repairs malformed local visitor state: %s", async saved => {
    const { values, options } = setup(); values.set(VISITOR_KEY, saved);
    await loadSiteCounts(options); expect(JSON.parse(values.get(VISITOR_KEY)!).id).toMatch(/^[a-f0-9-]{36}$/);
  });
  it("reads aggregates without tracking when storage is unavailable", async () => {
    const { options, fetcher } = setup(); await expect(loadSiteCounts({ ...options, storage: null })).resolves.toEqual(counts);
    expect(fetcher).toHaveBeenCalledOnce();
  });
  it("reads aggregates without tracking when storage throws", async () => {
    const { options, storage, fetcher } = setup(); storage.getItem.mockImplementation(() => { throw new Error("Storage blocked"); });
    await expect(loadSiteCounts(options)).resolves.toEqual(counts); expect(fetcher).toHaveBeenCalledOnce();
  });
  it("does not mark a failed insert as sent; retries remain server-idempotent", async () => {
    const { options, fetcher, values } = setup();
    fetcher.mockResolvedValueOnce(new Response("Unavailable", { status: 503 }));
    await expect(loadSiteCounts(options)).resolves.toEqual(counts);
    expect(JSON.parse(values.get(VISITOR_KEY)!).sentDay).toBeUndefined();
    await loadSiteCounts(options);
    expect(fetcher.mock.calls.filter(([url]) => String(url).endsWith("record_site_visit"))).toHaveLength(2);
  });
  it("rejects a failed count read instead of inventing a number", async () => {
    const { options, fetcher } = setup(); fetcher.mockResolvedValueOnce(new Response("Unavailable", { status: 503 }));
    await expect(loadSiteCounts({ ...options, storage: null })).rejects.toThrow("Counters unavailable");
  });
  it("accepts true zero counts without a fake starting number", () => {
    expect(parseSiteCounts({ ...counts, unique_visitors: 0, visitors_today: 0, accounts_created: 0 }).unique_visitors).toBe(0);
  });
  it.each([null, {}, { ...counts, unique_visitors: -1 }, { ...counts, accounts_created: "2" }, { ...counts, visitors_today: 1.5 }, { ...counts, day: "bad" }, { ...counts, unique_visitors: Infinity }])("rejects malformed aggregates: %s", value => expect(() => parseSiteCounts(value)).toThrow("Counters unavailable"));
});
