import test from "node:test";
import assert from "node:assert/strict";
import { registerHooks } from "node:module";
registerHooks({
  resolve(specifier, ctx, next) {
    return next(
      specifier === "./relatorios" ? "./relatorios.ts" : specifier,
      ctx,
    );
  },
});
const { search, analytics, dashboard } =
  await import("../lib/google-relatorios.ts");
const { csv } = await import("../lib/google-csv.ts");
const { readSnapshot, ranges, advice } = await import("../lib/relatorios.ts");
const end = "2026-03-01";
test("Datas adjacentes, campos ausentes, privacidade e recomendações", async () => {
  const [current, before] = ranges(end);
  assert.equal(current.start, "2026-02-02");
  assert.equal(before.end, "2026-02-01");
  const gsc = {
    clicks: 0,
    queries: [["exemplo", 0, 18, 0, 6]],
    privateField: "omitido",
  };
  const snap = (periods) =>
    readSnapshot(JSON.stringify({ periods }), "2026-03-02");
  const report = snap([
    { ...current, gsc, ga4: { pages: [["/abc?segredo=1", 25]] } },
    { ...before, gsc },
  ]);
  assert.equal(report.gsc.periods.length, 2);
  assert.equal(report.ga4.periods[0].ga4.pages[0][0], "/abc");
  assert(!JSON.stringify(report).includes("omitido"));
  assert.equal(advice(gsc).length, 1);
  assert.deepEqual(advice(), []);
  assert.deepEqual(snap([{ ...current, gsc: { ctr: 101 } }]), {});
  assert.deepEqual(
    snap([
      { ...current, gsc },
      { ...current, gsc },
    ]),
    {},
  );
  assert.deepEqual(snap([{ ...current, ga4: { sessions: null } }]), {});
  assert.deepEqual(snap([{ ...current, gsc: {} }]), {});
  if (!process.env.VERCEL) assert.deepEqual(await dashboard(end), {});
});
test("Search Console usa apenas dias completos, total independente e CTR percentual", async () => {
  const report = await search(async (url, b) => {
    assert(url.includes("www.jackdesigner.com.br"));
    if (b.dataState === "all")
      return { metadata: { first_incomplete_date: "2026-02-28" } };
    assert.equal(b.dataState, "final");
    return {
      rows: [
        {
          keys: b.dimensions,
          clicks: b.dimensions.length ? 1 : 2,
          impressions: 30,
          ctr: 0.05,
          position: 5,
        },
      ],
    };
  }, end);
  assert.equal(report.periods[0].end, "2026-02-27");
  assert.equal(report.periods[0].gsc.clicks, 2);
  assert.equal(report.periods[0].gsc.queries[0][3], 5);
});
test("GA4 separa sessões, páginas e eventos principais em lotes de até cinco", async () => {
  const result = await analytics(
    async (url, b) => {
      assert(url.endsWith("/properties/123:batchRunReports"));
      assert(b.requests.length <= 5);
      return {
        reports: b.requests.map((r) => ({
          rows: [
            {
              dimensionValues: [{ value: r.dimensions[0]?.name }],
              metricValues: [
                {
                  value: {
                    sessions: "7",
                    screenPageViews: "11",
                    keyEvents: "1",
                  }[r.metrics[0].name],
                },
              ],
            },
          ],
        })),
      };
    },
    "123",
    end,
  );
  const ga = result.periods[0].ga4;
  assert.equal(ga.sessions, 7);
  assert.deepEqual(ga.events, [["eventName", 1]]);
  assert.deepEqual(ga.pages, [["pagePath", 11]]);
  assert.deepEqual(ga.channels, [["sessionDefaultChannelGroup", 7]]);
  await assert.rejects(analytics(() => {}, "x", end));
});
test("Arquivos de relatórios em português e inglês não confundem eventos com vendas", () => {
  assert.deepEqual(
    csv(
      'Consultas principais,Cliques,Impressões,CTR,Posição\n"lojas, teste",1,25,4%,"7,2"',
      end,
    ).gsc.queries,
    [["lojas, teste", 1, 25, 4, 7.2]],
  );
  assert.deepEqual(
    csv("# Google Analytics\nCity,Sessions\nTeste,12", end).ga4.cities,
    [["Teste", 12]],
  );
  assert.deepEqual(
    csv("Nome do evento;Eventos principais\na;2", end).ga4.events,
    [["a", 2]],
  );
  assert.throws(() => csv("Nome do evento;Contagem de eventos\na;2", end));
  assert.throws(() =>
    csv("# Start date: 20010204\nCity,Sessions\nTeste,12", end),
  );
});
test("Sugestões próprias funcionam sem uma conexão Google", async () => {
  const { siteAdvice } = await import("../lib/relatorios.ts");
  assert.match(siteAdvice({}), /Ainda não há/);
  assert.match(siteAdvice({ visita: 8 }), /8 visitas/);
  assert.match(siteAdvice({ orcamento: 2 }), /2 cliques/);
  assert.match(siteAdvice({ whatsapp: 4 }), /4 cliques/);
});
