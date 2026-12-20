import "server-only";
import { JWT } from "google-auth-library";
import {
  ranges,
  readSnapshot,
  shift,
  type Row,
  type Dashboard,
  type Block,
} from "./relatorios";

type Post = (url: string, body: object) => Promise<unknown>;
type SearchRow = {
  keys?: string[];
  clicks: number;
  impressions: number;
  ctr: number;
  position: number;
};
type GAReport = {
  rows?: {
    dimensionValues?: { value: string }[];
    metricValues: { value: string }[];
  }[];
  metadata?: {
    subjectToThresholding?: boolean;
    dataLossFromOtherRow?: boolean;
  };
};
const google = "https://www.googleapis.com/";
const site = "https://www.jackdesigner.com.br/";
const searchURL =
  google +
  "webmasters/v3/sites/" +
  encodeURIComponent(site) +
  "/searchAnalytics/query";
export async function search(post: Post, end: string): Promise<Block> {
  const request = async (body: object) =>
    (await post(searchURL, body)) as {
      rows?: SearchRow[];
      metadata?: {
        first_incomplete_date?: string;
        firstIncompleteDate?: string;
      };
    };
  const probe = await request({
    startDate: shift(end, -10),
    endDate: end,
    dataState: "all",
    dimensions: ["date"],
  });
  const first =
    probe.metadata?.first_incomplete_date ??
    probe.metadata?.firstIncompleteDate;
  const periods = await Promise.all(
    ranges(first && first <= end ? shift(first, -1) : end).map(async (p) => {
      const [total, query, page] = await Promise.all(
        ["", "query", "page"].map(
          async (dim) =>
            (
              await request({
                startDate: p.start,
                endDate: p.end,
                dataState: "final",
                dimensions: dim ? [dim] : [],
                rowLimit: 25,
              })
            ).rows ?? [],
        ),
      );
      const t = total[0];
      const map = (rows: SearchRow[]) =>
        rows.map((r): Row => [
          r.keys![0],
          r.clicks,
          r.impressions,
          r.ctr * 100,
          r.position,
        ]);
      return {
        ...p,
        gsc: {
          ...(t
            ? {
                clicks: t.clicks,
                impressions: t.impressions,
                ctr: t.ctr * 100,
                position: t.position,
              }
            : {}),
          queries: map(query),
          pages: map(page),
        },
      };
    }),
  );
  return { source: "API", periods };
}
export async function analytics(
  post: Post,
  id: string,
  end: string,
): Promise<Block> {
  if (!/^\d+$/.test(id)) throw Error();
  const url =
    "https://analyticsdata.googleapis.com/v1beta/properties/" +
    id +
    ":batchRunReports";
  let warning = false;
  const periods = await Promise.all(
    ranges(end).map(async (p) => {
      const reports = [
        "",
        "sessionDefaultChannelGroup",
        "pagePath",
        "deviceCategory",
        "city",
        "eventName",
      ].map((d) => {
        const metricName =
          d === "eventName"
            ? "keyEvents"
            : d === "pagePath"
              ? "screenPageViews"
              : "sessions";
        return {
          dateRanges: [{ startDate: p.start, endDate: p.end }],
          dimensions: d ? [{ name: d }] : [],
          metrics: [{ name: metricName }],
          orderBys: [{ metric: { metricName }, desc: true }],
          limit: "25",
        };
      });
      async function batch(requests: typeof reports) {
        const data = (await post(url, { requests })) as { reports: GAReport[] };
        if (data.reports.length !== requests.length) throw Error();
        if (
          data.reports.some(
            (r) =>
              r.metadata?.subjectToThresholding ||
              r.metadata?.dataLossFromOtherRow,
          )
        )
          warning = true;
        return data.reports;
      }
      const [main, events] = await Promise.all([
        batch(reports.slice(0, 5)),
        batch(reports.slice(5)).catch(() => {
          warning = true;
          return [];
        }),
      ]);
      const map = (r?: GAReport) =>
        (r?.rows ?? []).map((v): Row => [
          v.dimensionValues![0].value,
          Number(v.metricValues[0].value),
        ]);
      const sessions = main[0].rows?.[0]?.metricValues[0].value;
      return {
        ...p,
        ga4: {
          sessions: sessions === undefined ? undefined : Number(sessions),
          channels: map(main[1]),
          pages: map(main[2]),
          devices: map(main[3]),
          cities: map(main[4]),
          events: map(events[0]).filter((r) => r[1] > 0),
        },
      };
    }),
  );
  return { source: "API", periods, warning };
}
function validate(block: Block, key: keyof Dashboard, today: string) {
  const parsed = readSnapshot(JSON.stringify(block), today)[key];
  if (!parsed) return undefined;
  return { ...parsed, source: "API" as const, warning: block.warning };
}
async function collect(today: string): Promise<Dashboard> {
  if (process.env.VERCEL_ENV !== "production" || !process.env.VERCEL) return {};
  const fallback = readSnapshot(process.env.JACK_GOOGLE_SNAPSHOT ?? "", today);
  try {
    const { client_email, private_key } = JSON.parse(
      process.env.JACK_GOOGLE_SERVICE_ACCOUNT ?? "",
    );
    if (!client_email?.endsWith(".iam.gserviceaccount.com") || !private_key)
      return fallback;
    const jwt = new JWT({
      email: client_email,
      key: private_key,
      scopes: ["webmasters.readonly", "analytics.readonly"].map(
        (s) => google + "auth/" + s,
      ),
    });
    const { access_token } = await jwt.authorize();
    if (!access_token) return fallback;
    const post: Post = async (url, body) => {
      const res = await fetch(url, {
        method: "POST",
        redirect: "error",
        cache: "no-store",
        signal: AbortSignal.timeout(8000),
        headers: {
          authorization: "Bearer " + access_token,
          "content-type": "application/json",
        },
        body: JSON.stringify(body),
      });
      if (!res.ok) throw Error();
      return res.json();
    };
    const end = shift(today, -1);
    const [gsc, ga4] = await Promise.all([
      search(
        post,
        shift(
          new Date().toLocaleDateString("sv-SE", {
            timeZone: "America/Los_Angeles",
          }),
          -1,
        ),
      )
        .then((b) => validate(b, "gsc", today))
        .catch(() => undefined),
      analytics(post, process.env.JACK_GA4_PROPERTY_ID ?? "", end)
        .then((b) => validate(b, "ga4", today))
        .catch(() => undefined),
    ]);
    return { gsc: gsc ?? fallback.gsc, ga4: ga4 ?? fallback.ga4 };
  } catch {
    return fallback;
  }
}
// Uma única empresa por implantação. A rota verifica a sessão antes de acessar este cache.
let cache: { day: string; until: number; data: Promise<Dashboard> } | undefined;
export function dashboard(today: string) {
  if (!cache || cache.day !== today || cache.until < Date.now())
    cache = { day: today, until: Date.now() + 900000, data: collect(today) };
  return cache.data;
}
