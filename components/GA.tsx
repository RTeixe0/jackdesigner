// components/GA.tsx
"use client";

import { contar } from "@/lib/eventos";
import { GA_ID } from "@/lib/gtag";
import { usePathname, useSearchParams } from "next/navigation";
import { useEffect } from "react";

export default function GA() {
  const pathname = usePathname();
  const searchParams = useSearchParams();

  useEffect(() => {
    if (pathname.startsWith("/painel")) return;
    function visita() {
      try {
        const now = Date.now(),
          last = Number(sessionStorage.getItem("jd-atividade"));
        if (now - last >= 1800000) contar("visita");
        sessionStorage.setItem("jd-atividade", String(now));
      } catch {
        /* sem armazenamento, não duplicar visitas */
      }
    }
    function click(e: MouseEvent) {
      const a = e.target instanceof Element ? e.target.closest("a") : null;
      if (!a) return;
      visita();
      if (a.hostname === "wa.me") contar("whatsapp");
      else if (a.origin === location.origin && a.pathname === "/orcamento")
        contar("orcamento");
    }
    visita();
    document.addEventListener("click", click, true);

    const qs = searchParams?.toString();
    const url = `${window.location.origin}${pathname}${qs ? `?${qs}` : ""}`;

    if (typeof window.gtag === "function") {
      window.gtag("event", "page_view", {
        page_title: document.title,
        page_location: url,
        page_path: pathname,
        send_to: GA_ID,
      });
    }
    return () => document.removeEventListener("click", click, true);
  }, [pathname, searchParams]);

  return null;
}
