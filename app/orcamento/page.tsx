import { Suspense } from "react";
import Form from "@/components/FecharOrcamento";
import { Processo } from "@/components/Catalogo";
import { meta, site } from "@/data/catalogo";
export const metadata = meta(
  "/orcamento",
  "Orçamento de fachadas e letreiros pelo WhatsApp | Jack Designer",
  "Solicite uma visita em Mogi Guaçu ou Mogi Mirim. Envie fotos e medidas pelo WhatsApp para avaliar seu projeto de comunicação visual.",
);
export default function Page() {
  return (
    <>
      <script
        type="application/ld+json"
        dangerouslySetInnerHTML={{
          __html: JSON.stringify({
            "@context": "https://schema.org",
            "@type": "ContactPage",
            url: site + "/orcamento",
            name: metadata.title,
            description: metadata.description,
            inLanguage: "pt-BR",
            publisher: { "@id": site + "/#empresa" },
          }).replace(/</g, "\\u003c"),
        }}
      />
      <div className="wrap blockpad quote">
        <p className="eyebrow">Mogi Guaçu e Mogi Mirim</p>
        <h1 className="heading">Peça seu orçamento</h1>
        <p>
          O valor depende das medidas, do material, da iluminação e do acesso
          para instalação. Se ainda não tiver as medidas, podemos conferi-las na
          visita ao seu estabelecimento.
        </p>
        <a href="https://wa.me/5519996565458?text=Ol%C3%A1%21%20Gostaria%20de%20agendar%20uma%20visita.">
          Conversar diretamente pelo WhatsApp ↗
        </a>
      </div>
      <Suspense>
        <Form />
      </Suspense>
      <Processo />
    </>
  );
}
