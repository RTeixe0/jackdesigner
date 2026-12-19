import type { MetadataRoute } from "next";
import { site } from "@/data/catalogo";
export default function robots(): MetadataRoute.Robots {
  return {
    rules: { userAgent: "*", allow: "/" },
    sitemap: [site + "/sitemap.xml", site + "/image-sitemap.xml"],
  };
}
