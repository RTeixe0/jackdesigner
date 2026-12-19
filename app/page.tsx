import Hero from "@/components/Hero";
import Portfolio from "@/components/Portfolio";
import Videos from "@/components/Videos";
import { Cards, Processo } from "@/components/Catalogo";
import { servicos, projetos, meta, site, fotoDe } from "@/data/catalogo";
import Link from "next/link";
import Image from "next/image";
import { ArrowUpRight } from "lucide-react";
export const metadata = {
  ...meta(
    "/",
    "Fachadas e letreiros em Mogi Guaçu e Mogi Mirim | Jack Designer",
    "Fachadas em ACM, letras caixa e luminosos em LED em Mogi Guaçu e Mogi Mirim. Veja projetos e peça um orçamento com visita ao seu estabelecimento.",
  ),
  verification: { google: "1lrazS0Dwfmp0NeaT0Y1E6jT0iUoVGUM6Yot0g5YEkU" },
};
export default function Home() {
  return (
    <>
      <script
        type="application/ld+json"
        dangerouslySetInnerHTML={{
          __html: JSON.stringify({
            "@context": "https://schema.org",
            "@type": "WebSite",
            url: site + "/",
            name: "Jack Designer",
            description: metadata.description,
            inLanguage: "pt-BR",
            publisher: { "@id": site + "/#empresa" },
          }).replace(/</g, "\\u003c"),
        }}
      />
      <Hero />
      <section className="wrap blockpad" id="servicos">
        <p className="eyebrow">Serviços</p>
        <h2 className="heading">Comunicação visual para empresas</h2>
        <div className="cards services">
          {servicos.map((s) => (
            <Link key={s.slug} href={"/servicos/" + s.slug}>
              <div className="photo">
                <Image
                  src={fotoDe(s.exemplo).foto}
                  alt={fotoDe(s.exemplo).alt}
                  fill
                  sizes="(max-width:700px) 94vw,33vw"
                />
              </div>
              <strong>
                {s.nome}
                <ArrowUpRight />
              </strong>
              <p>{s.resumo}</p>
            </Link>
          ))}
        </div>
      </section>
      <section className="tone" id="projetos">
        <div className="wrap blockpad">
          <p className="eyebrow">Projetos</p>
          <h2 className="heading">A marca de cada negócio</h2>
          <Cards items={projetos.slice(0, 3)} />
          <details>
            <summary>Ver mais projetos</summary>
            <Cards items={projetos.slice(3)} />
          </details>
        </div>
      </section>
      <Processo />
      <div id="orcamento" className="wrap call">
        <h2>Vamos conversar sobre seu projeto?</h2>
        <Link className="btn" href="/orcamento">
          Solicitar orçamento <ArrowUpRight />
        </Link>
      </div>
      <Portfolio />
      <h2 className="heading text-center">Projetos em vídeo</h2>
      <Videos />
    </>
  );
}
