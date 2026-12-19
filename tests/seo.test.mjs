import assert from "node:assert/strict";
import { readFileSync, existsSync } from "node:fs";
import test from "node:test";
import { projetos, servicos } from "../data/catalogo.ts";

// Execute após npm run build. Confira a saída estática sem depender de JavaScript no navegador.
const site = "https://www.jackdesigner.com.br";
const build = (name) => readFileSync(".next/server/app/" + name, "utf8");
const pages = new Map([
  ["/", "WebSite"],
  ["/orcamento", "ContactPage"],
  ...servicos.map((s) => ["/servicos/" + s.slug, "Service"]),
  ...projetos.map((p) => ["/projetos/" + p.slug, "CreativeWork"]),
]);
test("robots e sitemaps indicam as páginas e imagens públicas", () => {
  const robots = build("robots.txt.body");
  assert.match(robots, /Allow: \/$/m);
  for (const name of ["sitemap", "image-sitemap"])
    assert.ok(robots.includes("Sitemap: " + site + "/" + name + ".xml"));
  const urls = Array.from(
    build("sitemap.xml.body").matchAll(/<loc>(.*?)<\/loc>/g),
    (m) => m[1],
  );
  assert.deepEqual(
    urls.sort(),
    Array.from(pages.keys(), (path) => site + path).sort(),
  );
  const images = Array.from(
    build("image-sitemap.xml.body").matchAll(/<image:loc>(.*?)<\/image:loc>/g),
    (m) => new URL(m[1]),
  );
  for (const p of projetos)
    assert.ok(
      images.some((i) => i.pathname === p.foto),
      p.slug,
    );
  for (const img of images) {
    assert.equal(img.origin, site);
    assert.ok(
      existsSync("public" + decodeURIComponent(img.pathname)),
      img.href,
    );
  }
});
test("HTML indexável com títulos, descrições, canônicos e dados estruturados coerentes", () => {
  const titles = new Set(),
    descriptions = new Set();
  for (const [path, type] of pages) {
    const html = build((path === "/" ? "index" : path.slice(1)) + ".html");
    const url = site + path;
    assert.equal(html.match(/<h1\b/g)?.length, 1, path);
    assert.doesNotMatch(
      html,
      /noindex|streetAddress|postalCode|jackdesign\.com\.br/i,
    );
    const canonical = Array.from(
      html.matchAll(/<link rel="canonical" href="([^"]+)"/g),
      (m) => new URL(m[1]).href,
    );
    assert.deepEqual(canonical, [url]);
    const tags = new Map(
      Array.from(
        html.matchAll(/<meta (?:name|property)="([^"]+)" content="([^"]*)"/g),
        (m) => [m[1], m[2]],
      ),
    );
    const title = html.match(/<title>([^<]+)<\/title>/)?.[1],
      desc = tags.get("description");
    assert.ok(title && desc, path);
    titles.add(title);
    descriptions.add(desc);
    assert.equal(new URL(tags.get("og:url")).href, url);
    for (const network of ["og", "twitter"]) {
      assert.equal(tags.get(network + ":title"), title);
      assert.equal(tags.get(network + ":description"), desc);
      assert.ok(tags.get(network + ":image:alt"), path);
      const image = new URL(tags.get(network + ":image"));
      assert.equal(image.origin, site);
      assert.ok(existsSync("public" + image.pathname));
    }
    const nodes = Array.from(
      html.matchAll(
        /<script type="application\/ld\+json">([\s\S]*?)<\/script>/g,
      ),
      (m) => JSON.parse(m[1]),
    ).flat();
    assert.ok(
      nodes.some((n) => n["@type"] === type && n.url === url),
      path,
    );
    assert.ok(
      nodes.some(
        (n) =>
          n["@id"] === site + "/#empresa" && n.telephone === "+5519996565458",
      ),
    );
    if (type === "Service" || type === "CreativeWork")
      assert.equal(
        nodes
          .find((n) => n["@type"] === "BreadcrumbList")
          ?.itemListElement.at(-1).item,
        url,
      );
  }
  assert.equal(titles.size, pages.size);
  assert.equal(descriptions.size, pages.size);
});
