import { useState, useEffect } from "react";
import {
  advice,
  ranges,
  type Dashboard,
  type Period,
  type Row,
  type Block,
} from "@/lib/relatorios";
import { csv } from "@/lib/google-csv";
const number = (n?: number) =>
  n === undefined
    ? "—"
    : n.toLocaleString("pt-BR", { maximumFractionDigits: 2 });
const date = (d: string) => d.split("-").reverse().join("/");
const label = (p: Period) => date(p.start) + " a " + date(p.end);
function Metric({
  name,
  value,
  old,
  unit = "",
}: {
  name: string;
  value?: number;
  old?: number;
  unit?: string;
}) {
  return (
    <div className="metric">
      <span>{name}</span>
      <b>
        {number(value)}
        {value !== undefined && unit}
      </b>
      <small>
        {number(old)}
        {old !== undefined && unit}
      </small>
    </div>
  );
}
function Ranking({
  name,
  rows,
  prev,
  unit,
}: {
  name: string;
  rows?: Row[];
  prev?: Row[];
  unit?: string;
}) {
  const [more, expand] = useState(false);
  return (
    <details>
      <summary>{name}</summary>
      {!rows?.length ? (
        <p>Sem dados disponíveis.</p>
      ) : (
        <>
          {rows.slice(0, more ? 25 : 5).map(([title, n, imp, ctr, pos], i) => {
            const before = prev?.find((r) => r[0] === title);
            return (
              <div className="rank" key={i}>
                <b>
                  {title.replace(/^https:\/\/www\.jackdesigner\.com\.br/, "")}
                </b>
                <p>
                  {number(n)} {unit ?? "cliques"}
                  {!unit &&
                    " · " +
                      number(imp) +
                      " impressões · " +
                      number(ctr) +
                      "% CTR · posição " +
                      number(pos)}
                </p>
                {before && (
                  <small>
                    Antes · {number(before[1])} {unit ?? "cliques"}
                    {!unit &&
                      " · " +
                        number(before[2]) +
                        " impressões · " +
                        number(before[3]) +
                        "% CTR · posição " +
                        number(before[4])}
                  </small>
                )}
              </div>
            );
          })}
          {rows.length > 5 && (
            <button onClick={() => expand(!more)}>
              {more ? "Ver menos" : "Ver até 25"}
            </button>
          )}
        </>
      )}
    </details>
  );
}
function Source({ block }: { block?: Block }) {
  if (!block)
    return (
      <p>
        Dados indisponíveis. Aguarde a conexão com o Google ou abra um arquivo
        abaixo.
      </p>
    );
  const [p, prev] = block.periods;
  return (
    <>
      <small>{block.source} · 28 dias</small>
      <p>{label(p)}</p>
      <p>
        {prev ? "Antes · " + label(prev) : "Sem período anterior disponível"}
      </p>
      {block.warning && (
        <p>Alguns dados podem estar agrupados ou limitados pelo Google.</p>
      )}
      <div className="metric">
        <small>Indicador</small>
        <small>Período</small>
        <small>Antes</small>
      </div>
    </>
  );
}
export default function Google() {
  const [live, set] = useState<Dashboard>(),
    [local, show] = useState<Dashboard>({}),
    [message, tell] = useState(""),
    [end, choose] = useState(""),
    [previous, select] = useState(false);
  useEffect(() => {
    const abort = new AbortController();
    fetch("/api/jack/google", {
      headers: { "x-jack": "1" },
      signal: abort.signal,
      cache: "no-store",
    })
      .then(async (r) => {
        if (r.status === 401) {
          location.reload();
          return;
        }
        if (!r.ok) throw Error();
        set(await r.json());
      })
      .catch(() => {
        if (!abort.signal.aborted) {
          set({});
          tell("Não foi possível consultar os relatórios.");
        }
      });
    return () => abort.abort();
  }, []);
  const { gsc, ga4 } = { ...live, ...local };
  const [g, b] = gsc?.periods.map((p) => p.gsc) ?? [],
    [a, c] = ga4?.periods.map((p) => p.ga4) ?? [];
  const tips = advice(g, a);
  async function open(files: File[]) {
    try {
      if (
        !end ||
        end >=
          new Date().toLocaleDateString("sv-SE", {
            timeZone: "America/Sao_Paulo",
          }) ||
        !files.length ||
        files.length > 10
      )
        throw Error();
      const range = ranges(end)[previous ? 1 : 0];
      const next = structuredClone(local);
      for (const file of files) {
        if (file.size > 3000000) throw Error();
        const p = csv(await file.text(), range.end);
        const key = p.gsc ? "gsc" : "ga4";
        const block: Block = (next[key] ??= {
          source: "CSV local",
          periods: [],
        });
        if (previous && !block.periods[0]) throw Error();
        const index = previous ? 1 : 0;
        block.periods[index] = {
          ...range,
          [key]: { ...block.periods[index]?.[key], ...p[key] },
        };
      }
      show(next);
      tell("Relatório aberto só nesta tela.");
    } catch {
      tell(
        "Confira as datas e o formato do CSV. Abra o período recente antes do anterior.",
      );
    }
  }
  return (
    <div className="reports">
      <h1>Google</h1>
      <p>
        Últimos 28 dias completos disponíveis em cada fonte e os 28 anteriores.
        Confira as datas. O Google pode revisar dados recentes.
      </p>
      {!live && <p role="status">Consultando relatórios…</p>}
      {tips.length > 0 && (
        <section className="box">
          <h2>O que testar</h2>
          {tips.map((t) => (
            <p key={t}>{t}</p>
          ))}
        </section>
      )}
      <section className="box">
        <h2>Busca · Search Console</h2>
        <Source block={gsc} />
        {g && (
          <>
            <Metric
              name="Impressões"
              value={g.impressions}
              old={b?.impressions}
            />
            <Metric name="Cliques" value={g.clicks} old={b?.clicks} />
            <Metric
              name="Taxa de cliques"
              unit="%"
              value={g.ctr}
              old={b?.ctr}
            />
            <Metric name="Posição média" value={g.position} old={b?.position} />
            <p>
              CTR é a taxa de cliques. Na posição, quanto menor o número,
              melhor. Algumas buscas ficam ocultas por privacidade.
            </p>
            <Ranking
              name="Buscas dos clientes"
              rows={g.queries}
              prev={b?.queries}
            />
            <Ranking name="Páginas na busca" rows={g.pages} prev={b?.pages} />
          </>
        )}
      </section>
      <section className="box">
        <h2>Tráfego · Analytics 4</h2>
        <Source block={ga4} />
        {a && (
          <>
            <Metric name="Sessões" value={a.sessions} old={c?.sessions} />
            {(
              [
                ["channels", "Canais", "sessões"],
                ["pages", "Páginas", "visualizações"],
                ["devices", "Dispositivos", "sessões"],
                ["cities", "Cidades", "sessões"],
                ["events", "Eventos principais", "eventos"],
              ] as const
            ).map(([key, name, unit]) => (
              <Ranking
                key={key}
                name={name}
                unit={unit}
                rows={a[key]}
                prev={c?.[key]}
              />
            ))}
          </>
        )}
        <p>
          Eventos principais dependem da configuração do GA4. Na aba Resultados,
          o site conta visitas e cliques em orçamento e WhatsApp por conta
          própria. Cliques e eventos não confirmam vendas.
        </p>
      </section>
      <details className="box">
        <summary>Abrir relatórios em CSV</summary>
        <p>
          Use arquivos oficiais de 28 dias em português ou inglês. Selecione a
          data final do período recente. Os arquivos ficam nesta tela até sair
          da aba.
        </p>
        <label>
          Último dia do período recente
          <input
            type="date"
            value={end}
            onChange={(e) => {
              choose(e.target.value);
              show({});
              select(false);
              tell("");
            }}
          />
        </label>
        {end && (
          <>
            <select
              aria-label="Período do arquivo"
              value={Number(previous)}
              onChange={(e) => select(e.target.value === "1")}
            >
              {ranges(end).map((p, i) => (
                <option key={i} value={i}>
                  {label(p)}
                </option>
              ))}
            </select>
            <label>
              Arquivos CSV
              <input
                type="file"
                accept=".csv"
                multiple
                onChange={(e) => {
                  void open(Array.from(e.target.files ?? []));
                  e.target.value = "";
                }}
              />
            </label>
          </>
        )}
        <button
          onClick={() => {
            show({});
            tell("");
            select(false);
          }}
        >
          Fechar arquivos locais
        </button>
      </details>
      <p role="status">{message}</p>
    </div>
  );
}
