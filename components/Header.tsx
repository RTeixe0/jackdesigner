"use client";
import Image from "next/image";
import Link from "next/link";
import { Menu, X, ArrowUpRight } from "lucide-react";
import { useState } from "react";
export default function Header() {
  const [open, setOpen] = useState(false);
  return (
    <header
      className="mast"
      onKeyDown={(e) => {
        if (e.key === "Escape") setOpen(false);
      }}
    >
      <div
        className="wrap bar"
        onClick={(e) => {
          if ((e.target as Element).closest("a")) setOpen(false);
        }}
      >
        <Link href="/" aria-label="Jack Designer, início">
          <Image
            src="/logo-horizontal.png"
            width={185}
            height={40}
            alt="Jack Designer – fachadas e letreiros"
            priority
          />
        </Link>
        <nav id="nav" aria-label="Principal" className={open ? "shown" : ""}>
          {[
            ["Início", "hero"],
            ["Serviços", "servicos"],
            ["Projetos", "projetos"],
            ["Portfólio", "portfolio"],
            ["Vídeos", "videos"],
            ["Como funciona", "sobre"],
          ].map(([label, id]) => (
            <Link key={id} href={"/#" + id}>
              {label}
            </Link>
          ))}
        </nav>
        <Link className="btn small" href="/orcamento">
          Orçamento <ArrowUpRight size={18} />
        </Link>
        <button
          className="toggle"
          aria-label={open ? "Fechar menu" : "Abrir menu"}
          aria-controls="nav"
          aria-expanded={open}
          onClick={() => setOpen(!open)}
        >
          {open ? <X /> : <Menu />}
        </button>
      </div>
    </header>
  );
}
