export type Row = [string, number, ...number[]];
export type Search = {
  clicks?: number;
  impressions?: number;
  ctr?: number;
  position?: number;
  queries?: Row[];
  pages?: Row[];
};
export type Analytics = {
  sessions?: number;
  channels?: Row[];
  pages?: Row[];
  devices?: Row[];
  cities?: Row[];
  events?: Row[];
};
export type Period = {
  start: string;
  end: string;
  gsc?: Search;
  ga4?: Analytics;
};
export type Source = "API" | "Histórico privado" | "CSV local";
export type Block = { source: Source; periods: Period[]; warning?: boolean };
export type Dashboard = { gsc?: Block; ga4?: Block };
export function shift(day: string, n: number) {
  const d = new Date(day + "T00:00:00Z");
  d.setUTCDate(d.getUTCDate() + n);
  return d.toISOString().slice(0, 10);
}
export function ranges(end: string) {
  return [0, 28].map((n) => ({
    start: shift(end, -27 - n),
    end: shift(end, -n),
  }));
}
function numeric(x: unknown): number {
  if (typeof x !== "number" || !Number.isFinite(x) || x < 0 || x > 1e12)
    throw Error();
  return x;
}
function rows(x: unknown, search = false): Row[] {
  if (!Array.isArray(x)) throw Error();
  return x.slice(0, 25).map((r): Row => {
    if (
      !Array.isArray(r) ||
      typeof r[0] !== "string" ||
      !r[0].trim() ||
      r.length !== (search ? 5 : 2)
    )
      throw Error();
    if (search && numeric(r[3]) > 100) throw Error();
    return [
      r[0].split(/[?#]/)[0].slice(0, 200),
      numeric(r[1]),
      ...r.slice(2).map(numeric),
    ];
  });
}
export function readSnapshot(raw: string, today: string): Dashboard {
  const result: Dashboard = {};
  if (!raw || raw.length > 60000) return result;
  try {
    const list = JSON.parse(raw).periods;
    if (!Array.isArray(list) || !list.length || list.length > 2) return {};
    const expected = ranges(list[0].end);
    if (list[0].end >= today) return {};
    for (const [i, p] of list.entries()) {
      if (p.start !== expected[i].start || p.end !== expected[i].end) return {};
      for (const k of ["gsc", "ga4"] as const) {
        const data = p[k];
        if (!data) continue;
        const clean: Record<string, number | Row[]> = {};
        for (const key of k === "gsc"
          ? ["clicks", "impressions", "ctr", "position"]
          : ["sessions"]) {
          if (data[key] !== undefined) clean[key] = numeric(data[key]);
        }
        if (Number(clean.ctr) > 100) throw Error();
        for (const key of k === "gsc"
          ? ["queries", "pages"]
          : ["channels", "pages", "devices", "cities", "events"]) {
          if (data[key]?.length) clean[key] = rows(data[key], k === "gsc");
        }
        if (Object.keys(clean).length && (i === 0 || result[k])) {
          const block = (result[k] ??= {
            source: "Histórico privado",
            periods: [],
          });
          block.periods.push({ ...expected[i], [k]: clean });
        }
      }
    }
    return result;
  } catch {
    return {};
  }
}
export function advice(g?: Search, a?: Analytics) {
  const tips: string[] = [];
  const q = g?.queries
    ?.filter((r) => r[2] >= 10 && r[3] < 3)
    .sort((x, y) => y[2] - x[2])[0];
  if (q)
    tips.push(
      "“" +
        q[0] +
        "” apareceu " +
        q[2] +
        " vezes e teve " +
        q[1] +
        " cliques. Revise o título e a descrição do serviço correspondente e compare a taxa de cliques no próximo período.",
    );
  const page = a?.pages?.find((r) => r[1] > 0 && !r[0].includes("/painel"));
  if (page)
    tips.push(
      "A página " +
        page[0] +
        " teve " +
        page[1] +
        " visualizações. Confira se o botão de orçamento aparece logo no início e teste o WhatsApp pelo celular.",
    );
  const city = a?.cities?.find(
    (r) => r[1] > 0 && !/not set|not provided|não definido/i.test(r[0]),
  );
  if (city)
    tips.push(
      city[0] +
        " trouxe " +
        city[1] +
        " sessões. Se a cidade faz parte da área atendida, destaque exemplos reais da região e confira os pedidos recebidos.",
    );
  if (!tips.length && g?.impressions && g.clicks === 0)
    tips.push(
      "Houve " +
        g.impressions +
        " impressões e nenhum clique. Confira como o nome do serviço e a cidade aparecem no resultado da busca.",
    );
  return tips;
}

export function siteAdvice({
  visita = 0,
  orcamento = 0,
  whatsapp = 0,
}: Record<string, number>) {
  if (whatsapp > 0)
    return (
      "Compare os " +
      whatsapp +
      " cliques no WhatsApp com as conversas recebidas no período. Anote quantas viraram pedidos de orçamento e quantas fecharam negócio."
    );
  if (orcamento > 0)
    return (
      "O botão de orçamento recebeu " +
      orcamento +
      " cliques e o WhatsApp não teve cliques registrados. Teste o caminho pelo celular e confira se fica claro quais medidas e fotos enviar."
    );
  if (visita > 0)
    return (
      "O site registrou " +
      visita +
      " visitas sem cliques em orçamento ou WhatsApp. Teste uma foto de obra recente junto ao botão de orçamento e acompanhe os próximos dias."
    );
  return "Ainda não há atividade registrada neste período. Confira o link do site no Perfil da Empresa e compartilhe a página de um projeto recente.";
}
