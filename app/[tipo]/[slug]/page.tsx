import { notFound } from "next/navigation";
import Link from "next/link";
import Image from "next/image";
import { ArrowUpRight } from "lucide-react";
import {
  servicos,
  projetos,
  areas,
  site,
  meta,
  fotoDe,
  opcoes,
} from "@/data/catalogo";
import { Cards } from "@/components/Catalogo";
type Props = { params: Promise<{ tipo: string; slug: string }> };
export const dynamicParams = false;
export function generateStaticParams() {
  return [
    ...servicos.map((s) => ({ tipo: "servicos", slug: s.slug })),
    ...projetos.map((p) => ({ tipo: "projetos", slug: p.slug })),
  ];
}
async function detalhe({ params }: Props) {
  const { tipo, slug } = await params;
  const s =
    tipo === "servicos" ? servicos.find((s) => s.slug === slug) : undefined;
  const p = s
    ? fotoDe(s.exemplo)
    : tipo === "projetos"
      ? projetos.find((p) => p.slug === slug)
      : undefined;
  if (!p) return notFound();
  const servico = s ?? servicos.find((s) => s.slug === p.servico)!;
  return {
    s,
    p,
    servico,
    path: "/" + tipo + "/" + slug,
    titulo: s?.nome ?? p.nome,
    descricao: s?.resumo ?? p.texto,
  };
}
export async function generateMetadata(props: Props) {
  const { s, p, servico, path, titulo } = await detalhe(props);
  const title = s
    ? titulo + " | Mogi Guaçu e Mogi Mirim"
    : titulo + " – " + servico.nome;
  const description = s
    ? s.resumo +
      " Peça um orçamento com visita ao seu estabelecimento em Mogi Guaçu ou Mogi Mirim."
    : p.nome + ": " + p.alt + ". Veja o projeto e solicite um orçamento.";
  return meta(path, title + " | Jack Designer", description, p);
}
export default async function Page(props: Props) {
  const { s, p, servico, path, titulo, descricao } = await detalhe(props);
  const schema = {
    "@context": "https://schema.org",
    "@type": s ? "Service" : "CreativeWork",
    "@id": site + path + "#item",
    name: titulo,
    mainEntityOfPage: site + path,
    description: descricao,
    url: site + path,
    image: site + p.foto,
    ...(s
      ? {
          serviceType: s.nome,
          areaServed: areas,
          provider: { "@id": site + "/#empresa" },
        }
      : {
          about: { "@id": site + "/servicos/" + servico.slug + "#item" },
          creator: { "@id": site + "/#empresa" },
        }),
  };
  return (
    <article className="wrap blockpad">
      <script
        type="application/ld+json"
        dangerouslySetInnerHTML={{
          __html: JSON.stringify([
            schema,
            {
              "@context": "https://schema.org",
              "@type": "BreadcrumbList",
              itemListElement: [
                {
                  "@type": "ListItem",
                  position: 1,
                  name: "Início",
                  item: site + "/",
                },
                ...(s
                  ? []
                  : [
                      {
                        "@type": "ListItem",
                        position: 2,
                        name: servico.nome,
                        item: site + "/servicos/" + servico.slug,
                      },
                    ]),
                {
                  "@type": "ListItem",
                  position: s ? 2 : 3,
                  name: titulo,
                  item: site + path,
                },
              ],
            },
          ]).replace(/</g, "\\u003c"),
        }}
      />
      <Link href={s ? "/#servicos" : "/#projetos"}>
        ← {s ? "Serviços" : "Projetos"}
      </Link>
      <div className="feature">
        <div>
          <p className="eyebrow">
            {s ? "Mogi Guaçu e Mogi Mirim" : servico.nome}
          </p>
          <h1 className="heading">{titulo}</h1>
          <p>{descricao}</p>
          {s ? (
            <>
              <p>{s.texto}</p>
              <h2>O que influencia o preço?</h2>
              <p>{s.custo}</p>
              <p>{opcoes[s.slug]}</p>
            </>
          ) : (
            <p>
              Gostou desta referência? Veja as opções de{" "}
              <Link href={"/servicos/" + servico.slug}>
                {servico.nome.toLowerCase()}
              </Link>{" "}
              e envie uma foto do seu espaço para avaliarmos as medidas e o
              acabamento.
            </p>
          )}
          <Link
            className="btn"
            href={
              "/orcamento?servico=" +
              servico.slug +
              (s ? "" : "&projeto=" + p.slug)
            }
          >
            Pedir orçamento <ArrowUpRight />
          </Link>
        </div>
        <figure>
          <Image
            width={1400}
            height={1050}
            priority
            src={p.foto}
            alt={p.alt}
            sizes="(max-width:800px) 95vw,50vw"
          />
          <figcaption>
            {s ? (
              <Link href={"/projetos/" + p.slug}>Ver projeto · {p.nome} ↗</Link>
            ) : (
              p.alt
            )}
          </figcaption>
        </figure>
      </div>
      <h2 className="heading">Outros projetos</h2>
      <Cards
        items={projetos
          .filter((x) => x.slug !== p.slug)
          .sort(
            (a, b) =>
              Number(b.servico === servico.slug) -
              Number(a.servico === servico.slug),
          )
          .slice(0, 3)}
      />
    </article>
  );
}
