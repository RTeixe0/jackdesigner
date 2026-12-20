import { ranges, type Period, type Row } from "./relatorios";
const norm = (s: string) =>
  s
    .normalize("NFD")
    .replace(/[\u0300-\u036f]/g, "")
    .toLowerCase()
    .trim();
function split(line: string, sep: string) {
  const values = [""];
  let quoted = false;
  for (let i = 0; i < line.length; i++) {
    const c = line[i];
    if (c === '"') {
      if (quoted && line[i + 1] === '"') {
        values[values.length - 1] += '"';
        i++;
      } else quoted = !quoted;
    } else if (c === sep && !quoted) values.push("");
    else values[values.length - 1] += c;
  }
  if (quoted) throw Error();
  return values.map((x) => x.trim());
}
function num(s: string) {
  const val = s?.replace(/[%\s]/g, "").replace(",", ".");
  if (!/^\d+(\.\d+)?$/.test(val) || !Number.isFinite(Number(val)))
    throw Error();
  return Number(val);
}
export function csv(text: string, end: string): Period {
  const p = ranges(end)[0];
  const lines = text
    .replace(/^\uFEFF/, "")
    .split(/\r?\n/)
    .filter((s) => s.trim());
  if (
    lines.some(
      (l) =>
        /^#.*(?:start date|data de inicio|data inicial|end date|data de termino|data final)/i.test(
          norm(l),
        ) &&
        /\d{8}/.test(l) &&
        ![p.start, p.end].some((d) => l.includes(d.replaceAll("-", ""))),
    )
  )
    throw Error();
  const table = lines.filter((s) => !s.startsWith("#"));
  const sep = table[0].includes(";") ? ";" : ",";
  const head = split(table[0], sep).map(norm);
  const data = table
    .slice(1)
    .map((l) => split(l, sep))
    .filter((r) => r[0] && r.length === head.length);
  if (!data.length) throw Error();
  const col = (re: RegExp) => head.findIndex((h) => re.test(h));
  const clicks = col(/^(cliques|clicks)$/);
  if (clicks >= 0) {
    const rows = data.map((r): Row => [
      r[0],
      num(r[clicks]),
      num(r[col(/^(impressoes|impressions)$/)]),
      num(r[col(/^ctr$/)]),
      num(r[col(/^(posicao|position)/)]),
    ]);
    if (/^(data|date)$/.test(head[0])) {
      const dates = new Set(rows.map((r) => r[0]));
      if (
        dates.size !== 28 ||
        rows.length !== 28 ||
        rows.some(
          (r) =>
            r[0] < p.start || r[0] > end || !/^\d{4}-\d{2}-\d{2}$/.test(r[0]),
        )
      )
        throw Error();
      const impressions = rows.reduce((n, r) => n + r[2], 0),
        total = rows.reduce((n, r) => n + r[1], 0);
      return {
        ...p,
        gsc: {
          clicks: total,
          impressions,
          ...(impressions
            ? {
                ctr: (100 * total) / impressions,
                position:
                  rows.reduce((n, r) => n + r[2] * r[4], 0) / impressions,
              }
            : {}),
        },
      };
    }
    const key = /consultas|queries/.test(head[0])
      ? "queries"
      : /paginas|pages/.test(head[0])
        ? "pages"
        : null;
    if (!key) throw Error();
    return { ...p, gsc: { [key]: rows.slice(0, 25) } };
  }
  const dim = head[0];
  const key = /channel|canais|canal/.test(dim)
    ? "channels"
    : /page path|caminho da pagina|page title|titulo da pagina/.test(dim)
      ? "pages"
      : /dispositivo|device category/.test(dim)
        ? "devices"
        : /^(cidade|city)$/.test(dim)
          ? "cities"
          : /event name|nome do evento/.test(dim)
            ? "events"
            : null;
  if (!key) throw Error();
  const idx = col(
    key === "pages"
      ? /^(views|visualizacoes)$/
      : key === "events"
        ? /^(key events|eventos principais|eventos importantes|conversions|conversoes)$/
        : /^(sessions|sessoes)$/,
  );
  if (idx < 0) throw Error();
  const rows = data
    .filter((r) => !/^total$/i.test(r[0]))
    .map((r): Row => [r[0], num(r[idx])])
    .sort((a, b) => b[1] - a[1])
    .slice(0, 25);
  if (!rows.length) throw Error();
  const total = data.find((r) => /^total$/i.test(r[0]));
  return {
    ...p,
    ga4: {
      [key]: rows,
      ...(total && key === "channels" ? { sessions: num(total[idx]) } : {}),
    },
  };
}
