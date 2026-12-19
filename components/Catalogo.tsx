import Link from "next/link";
import Image from "next/image";
import { ArrowUpRight } from "lucide-react";
import { projetos, servicos } from "@/data/catalogo";
export function Cards({ items }: { items: typeof projetos }) {
  return (
    <div className="cards">
      {items.map((p) => (
        <Link href={"/projetos/" + p.slug} key={p.slug}>
          <div className="photo">
            <Image
              src={p.foto}
              alt={p.alt}
              fill
              sizes="(max-width: 700px) 94vw, 33vw"
            />
          </div>
          <strong>
            {p.nome}
            <ArrowUpRight />
          </strong>
          <small>{servicos.find((s) => s.slug === p.servico)?.nome}</small>
        </Link>
      ))}
    </div>
  );
}
export function Processo() {
  return (
    <section className="wrap blockpad" id="sobre">
      <p className="eyebrow">Como funciona</p>
      <h2 className="heading">Do orçamento à instalação</h2>
      <ol className="steps">
        {[
          [
            "Primeiro contato",
            "Envie pelo WhatsApp a cidade, uma foto do local e as medidas aproximadas, se tiver. Conte o que deseja mudar.",
          ],
          [
            "Visita ao local",
            "Combinamos a visita em Mogi Guaçu ou Mogi Mirim para conferir medidas, superfícies, acesso e pontos de energia.",
          ],
          [
            "Prévia em 3D",
            "Veja como a proposta se encaixa no espaço e avalie proporções, cores e posição da marca antes de aprovar.",
          ],
          [
            "Fabricação e instalação",
            "Com o projeto aprovado, fabricamos as peças e combinamos a instalação no seu estabelecimento.",
          ],
        ].map(([nome, texto], i) => (
          <li key={nome}>
            <b>0{i + 1}</b>
            <h3>{nome}</h3>
            <p>{texto}</p>
          </li>
        ))}
      </ol>
    </section>
  );
}
