"use client";
import { useState } from "react";
import {
  ArrowLeft,
  ArrowRight,
  ArrowUpRight,
  MapPin,
  MessageCircle,
} from "lucide-react";
import Image from "next/image";
import Link from "next/link";
import { projetos } from "@/data/catalogo";
import { track } from "@/lib/gtag";
export default function Hero() {
  const [index, set] = useState(0),
    p = projetos[index];
  return (
    <section id="hero" className="showcase">
      <Image
        key={p.slug}
        src={p.foto}
        fill
        priority
        sizes="100vw"
        alt={p.alt}
      />
      <div className="wrap stage">
        <div className="pitch">
          <p className="eyebrow">
            <MapPin size={16} />
            Mogi Guaçu e Mogi Mirim • SP
          </p>
          <h1>
            Fachadas e <br />
            <em>letreiros</em> sob <br />
            medida.
          </h1>
          <p className="intro">
            Da prévia em 3D à instalação, cuidamos da comunicação visual do seu
            negócio.
          </p>
          <div className="actions">
            <a
              className="btn"
              onClick={() => track.contactWhatsApp({ location: "hero" })}
              href="https://wa.me/5519996565458?text=Ol%C3%A1%21%20Gostaria%20de%20pedir%20um%20or%C3%A7amento."
            >
              <MessageCircle size={21} />
              Pedir orçamento
            </a>
            <a className="secondary" href="#projetos">
              Ver projetos <ArrowRight size={18} />
            </a>
          </div>
        </div>
        <div className="controls">
          <div className="slide">
            <button
              aria-label="Projeto anterior"
              onClick={() => set((index + 2) % 3)}
            >
              <ArrowLeft />
            </button>
            <button
              aria-label="Próximo projeto"
              onClick={() => set((index + 1) % 3)}
            >
              <ArrowRight />
            </button>
            <span>0{index + 1}</span>
            <div className="rail">
              <b style={{ width: ((index + 1) * 100) / 3 + "%" }} />
            </div>
            03
          </div>
          <Link aria-live="polite" href={"/projetos/" + p.slug}>
            {p.nome} <ArrowUpRight size={19} />
          </Link>
        </div>
      </div>
    </section>
  );
}
