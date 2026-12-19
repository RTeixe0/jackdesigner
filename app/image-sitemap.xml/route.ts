import { site, projetos } from "@/data/catalogo";
import portfolio from "@/data/portfolio.json";
export const dynamic = "force-static";
function entry(path: string, images: string[]) {
  return (
    "<url><loc>" +
    site +
    path +
    "</loc>" +
    images
      .map(
        (src) =>
          "<image:image><image:loc>" +
          site +
          src +
          "</image:loc></image:image>",
      )
      .join("") +
    "</url>"
  );
}
export function GET() {
  return new Response(
    '<?xml version="1.0" encoding="UTF-8"?><urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9" xmlns:image="http://www.google.com/schemas/sitemap-image/1.1">' +
      entry(
        "/",
        portfolio.map((p) => "/portfolio/" + encodeURIComponent(p.file_name)),
      ) +
      projetos.map((p) => entry("/projetos/" + p.slug, [p.foto])).join("") +
      "</urlset>",
    { headers: { "Content-Type": "application/xml; charset=utf-8" } },
  );
}
