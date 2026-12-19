import type { MetadataRoute } from "next";
import { site, projetos, servicos } from "@/data/catalogo";
export default function sitemap(): MetadataRoute.Sitemap {
  return [
    "/",
    "/orcamento",
    ...servicos.map((s) => "/servicos/" + s.slug),
    ...projetos.map((p) => "/projetos/" + p.slug),
  ].map((path) => ({ url: site + path }));
}
