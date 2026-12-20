"use client";
import { useCallback, useEffect, useState } from "react";
import { siteAdvice } from "@/lib/relatorios";
import Google from "./Google";
import Image from "next/image";
import {
  Search,
  BarChart3,
  Camera,
  ChevronRight,
  Copy,
  Eye,
  EyeOff,
  Images,
  LockKeyhole,
  LogOut,
  MessageCircle,
  MousePointerClick,
  Share,
  Star,
  Trash2,
  UsersRound,
} from "lucide-react";
import { servicos } from "@/data/catalogo";
import { preparar } from "./preparar";
type Foto = { id: string; title: string; service: string };
type Resumo = {
  local: boolean;
  desde: string;
  ate: string;
  totais: Record<string, number>;
  fotos: Foto[];
};
const review = "https://g.page/r/CYA7Idz01j3hEBM/review";
const date = (s: string) => s.split("-").reverse().slice(0, 2).join("/");
async function api(path: string, body?: FormData | Record<string, string>) {
  const form = body instanceof FormData;
  const res = await fetch("/api/jack/" + path, {
    method: body ? "POST" : "GET",
    cache: "no-store",
    headers: {
      "x-jack": "1",
      ...(form ? {} : { "Content-Type": "application/json" }),
    },
    body: form ? body : JSON.stringify(body),
  });
  const data = await res.json();
  if (!res.ok) throw Object.assign(Error(data.erro), { status: res.status });
  return data;
}
export default function Painel({
  emailLogin,
  antigo,
}: {
  emailLogin: boolean;
  antigo: boolean;
}) {
  type Etapa = "antigo" | "entrar" | "recuperar" | "redefinir";
  const [etapa, passo] = useState<Etapa>(emailLogin ? "entrar" : "antigo");
  const [endereco, email] = useState("");
  const codigo = etapa === "redefinir",
    pedir = etapa === "recuperar";
  const [info, set] = useState<Resumo | null>(null),
    [busy, wait] = useState(true),
    [notice, tell] = useState(""),
    [days, period] = useState(7),
    [tab, select] = useState("Resultados"),
    [visible, show] = useState(false);
  const [photo, preview] = useState<{ src: string; blob: Blob } | null>(null);
  useEffect(
    () => () => {
      if (photo) URL.revokeObjectURL(photo.src);
    },
    [photo],
  );
  const run = useCallback(async (fn: () => Promise<void>, initial = false) => {
    wait(true);
    tell("");
    try {
      await fn();
    } catch (e) {
      const status = (e as { status?: number }).status;
      if (status === 401) {
        set(null);
        preview(null);
        select("Resultados");
      }
      if (!(initial && status === 401))
        tell(
          status && e instanceof Error
            ? e.message
            : "Não foi possível concluir. Confira a conexão e tente novamente.",
        );
    } finally {
      wait(false);
    }
  }, []);
  const load = useCallback(async (n: number) => {
    const data = await api("resumo?dias=" + n);
    set(data);
    period(n);
  }, []);
  useEffect(() => {
    const t = setTimeout(() => void run(() => load(7), true), 0);
    return () => clearTimeout(t);
  }, [load, run]);
  function mudar(next: Etapa) {
    passo(next);
    tell("");
    show(false);
  }

  function change(t: string) {
    tell("");
    select(t);
    preview(null);
    window.scrollTo(0, 0);
  }
  const status = (
    <p role="status" className="feedback">
      {busy ? "Aguarde…" : notice}
    </p>
  );
  return (
    <div className="owner">
      <header>
        <Image
          src="/logo-horizontal.png"
          alt="Jack Designer"
          width={154}
          height={34}
          priority
        />
        {info ? (
          <button
            className="quiet"
            disabled={busy}
            onClick={() =>
              run(async () => {
                await api("sair", {});
                set(null);
                email("");
                mudar(emailLogin ? "entrar" : "antigo");
                change("Resultados");
              })
            }
          >
            <LogOut size={17} /> Sair
          </button>
        ) : (
          <LockKeyhole size={18} />
        )}
      </header>
      {!info ? (
        <form
          method="post"
          key={etapa}
          className="box login"
          onSubmit={(e) => {
            e.preventDefault();
            const form = new FormData(e.currentTarget);
            const senha = String(form.get("senha") ?? "");
            const data = { email: endereco.trim() };
            void run(async () => {
              if (pedir) {
                await api("recuperar", data);
                mudar("redefinir");
                return;
              }
              if (codigo) {
                if (senha !== form.get("repetir")) {
                  tell("As duas senhas precisam ser iguais.");
                  return;
                }
                await api("redefinir", {
                  ...data,
                  senha,
                  codigo: String(form.get("codigo")).trim(),
                });
                mudar("entrar");
                tell("Senha atualizada. Entre com a nova senha.");
                return;
              }
              await api(
                "entrar",
                etapa === "antigo" ? { senha } : { ...data, senha },
              );
              show(false);
              email("");
              await load(7);
            });
          }}
        >
          <div className="symbol">
            <LockKeyhole />
          </div>
          <h1>
            {pedir
              ? "Recuperar senha"
              : codigo
                ? "Nova senha"
                : "Painel privado"}
          </h1>
          <p>
            {pedir
              ? "Informe seu e-mail para receber um código de acesso."
              : codigo
                ? "Se o e-mail estiver autorizado, você receberá um código. Confira também o spam."
                : "Entre para ver os resultados do site e publicar fotos."}
          </p>
          {etapa !== "antigo" ? (
            <label>
              E-mail
              <input
                name="email"
                type="email"
                value={endereco}
                onChange={(e) => email(e.target.value)}
                required
                autoComplete="username"
                autoCapitalize="none"
                spellCheck={false}
                maxLength={254}
                readOnly={codigo}
              />
            </label>
          ) : (
            <input
              type="hidden"
              name="username"
              value="Jack Designer"
              autoComplete="username"
            />
          )}
          {codigo && (
            <label>
              Código do e-mail
              <input
                name="codigo"
                required
                inputMode="numeric"
                autoComplete="one-time-code"
                pattern="[0-9]{6,10}"
                maxLength={10}
              />
            </label>
          )}
          {!pedir && (
            <label>
              {codigo ? "Nova senha · 12 caracteres ou mais" : "Senha"}
              <div className="pass">
                <input
                  name="senha"
                  type={visible ? "text" : "password"}
                  autoComplete={codigo ? "new-password" : "current-password"}
                  minLength={codigo ? 12 : 1}
                  maxLength={256}
                  required
                  autoCapitalize="none"
                  spellCheck={false}
                />
                <button
                  type="button"
                  aria-label={visible ? "Ocultar senha" : "Mostrar senha"}
                  onClick={() => show(!visible)}
                >
                  {visible ? <EyeOff /> : <Eye />}
                </button>
              </div>
            </label>
          )}
          {codigo && (
            <label>
              Repita a nova senha
              <input
                type="password"
                name="repetir"
                autoComplete="new-password"
                required
                minLength={12}
                maxLength={256}
              />
            </label>
          )}
          <button className="gold" disabled={busy}>
            {pedir ? "Enviar código" : codigo ? "Salvar nova senha" : "Entrar"}{" "}
            <ChevronRight size={20} />
          </button>
          {status}
          {emailLogin && (
            <div className="opcoes">
              {etapa === "entrar" && (
                <button
                  type="button"
                  disabled={busy}
                  onClick={() => mudar("recuperar")}
                >
                  Esqueci minha senha
                </button>
              )}
              {codigo && (
                <button
                  type="button"
                  disabled={busy}
                  onClick={() => mudar("recuperar")}
                >
                  Solicitar outro código
                </button>
              )}
              {etapa !== "entrar" && (
                <button
                  type="button"
                  disabled={busy}
                  onClick={() => mudar("entrar")}
                >
                  Voltar ao login
                </button>
              )}
              {antigo && etapa === "entrar" && (
                <button
                  type="button"
                  disabled={busy}
                  onClick={() => mudar("antigo")}
                >
                  Usar acesso anterior
                </button>
              )}
            </div>
          )}
        </form>
      ) : (
        <>
          <nav>
            {(
              [
                ["Resultados", BarChart3],
                ["Google", Search],
                ["Fotos", Images],
              ] as const
            ).map(([label, Icon]) => (
              <button
                key={String(label)}
                disabled={busy}
                aria-pressed={label === tab}
                onClick={() => {
                  change(String(label));
                  void run(() => load(days));
                }}
              >
                <Icon size={19} />
                {String(label)}
              </button>
            ))}
          </nav>
          {info.local && (
            <p className="local">Prévia local · Apenas neste computador</p>
          )}
          {status}
          {tab === "Google" ? (
            <Google />
          ) : tab === "Resultados" ? (
            <>
              <div className="row">
                <h1>Seu site</h1>
                <select
                  aria-label="Período"
                  disabled={busy}
                  value={days}
                  onChange={(e) => {
                    const n = Number(e.target.value);
                    void run(() => load(n));
                  }}
                >
                  {[1, 7, 30, 90].map((n) => (
                    <option value={n} key={n}>
                      {n === 1 ? "Hoje" : n + " dias"}
                    </option>
                  ))}
                </select>
              </div>
              <p>
                {date(info.desde)} a {date(info.ate)} · Horário de Brasília
              </p>
              <div className="box numbers">
                {(
                  [
                    ["visita", "Visitas ao site", UsersRound],
                    ["orcamento", "Cliques em orçamento", MousePointerClick],
                    ["whatsapp", "Cliques no WhatsApp", MessageCircle],
                  ] as const
                ).map(([key, label, Icon]) => (
                  <div key={key}>
                    <Icon size={20} />
                    <span>{label}</span>
                    <strong>{info.totais[key] ?? 0}</strong>
                  </div>
                ))}
              </div>
              <p className="note">
                Fonte: contagem do próprio site desde a ativação. Uma visita por
                aba após 30 minutos sem atividade. Cliques não confirmam
                mensagens ou vendas.
              </p>
              <section className="box">
                <h2>Próximo passo</h2>
                <p>{siteAdvice(info.totais)}</p>
              </section>
              <button
                className="gold"
                disabled={busy}
                onClick={() => change("Fotos")}
              >
                <Camera size={21} />
                Adicionar foto
              </button>
              <section className="box">
                <h2>
                  <Star size={19} />
                  Avaliações no Google
                </h2>
                <p>Envie o link para quem já foi atendido.</p>
                <div className="pair">
                  <button
                    onClick={() =>
                      run(async () => {
                        await navigator.clipboard.writeText(review);
                        tell("Link copiado!");
                      })
                    }
                  >
                    <Copy size={17} />
                    Copiar link
                  </button>
                  <button
                    onClick={() =>
                      run(async () => {
                        if (navigator.share)
                          await navigator
                            .share({
                              title: "Avalie a Jack Designer",
                              url: review,
                            })
                            .catch((e) => {
                              if (e.name !== "AbortError") throw e;
                            });
                        else {
                          await navigator.clipboard.writeText(review);
                          tell("Link copiado para compartilhar.");
                        }
                      })
                    }
                  >
                    <Share size={17} />
                    Compartilhar
                  </button>
                </div>
                <a href={review} target="_blank" rel="noreferrer">
                  Abrir link de avaliação ↗
                </a>
              </section>
            </>
          ) : (
            <>
              <h1>Fotos do site</h1>
              <form
                className="box upload"
                onSubmit={(e) => {
                  e.preventDefault();
                  if (
                    !photo ||
                    !confirm("Publicar esta foto no portfólio do site?")
                  )
                    return;
                  const form = e.currentTarget,
                    data = new FormData(form);
                  data.set("foto", photo.blob, "projeto.jpg");
                  void run(async () => {
                    await api("publicar", data);
                    preview(null);
                    form.reset();
                    await load(days);
                    tell("Foto publicada no portfólio.");
                    window.scrollTo(0, 0);
                  });
                }}
              >
                <label className="pick">
                  {photo ? (
                    <Image
                      unoptimized
                      src={photo.src}
                      alt="Prévia da foto"
                      width={500}
                      height={360}
                    />
                  ) : (
                    <Camera size={32} />
                  )}
                  <b>{photo ? "Trocar foto" : "Escolher foto"}</b>
                  <small>
                    {photo
                      ? "Confira a imagem antes de publicar."
                      : "JPEG ou HEIC · até 32 MB"}
                  </small>
                  <input
                    aria-label="Escolher foto"
                    type="file"
                    disabled={busy}
                    accept=".jpg,.jpeg,.heic,.heif,image/jpeg,image/heic,image/heif"
                    onChange={(e) => {
                      const file = e.target.files?.[0];
                      e.target.value = "";
                      if (!file) return;
                      preview(null);
                      void run(async () => {
                        try {
                          const blob = await preparar(file);
                          preview({ src: URL.createObjectURL(blob), blob });
                        } catch {
                          tell(
                            "Não consegui preparar a foto. Tente um JPEG ou HEIC de até 32 MB.",
                          );
                        }
                      });
                    }}
                  />
                </label>
                <label>
                  Título
                  <input
                    name="titulo"
                    placeholder="Ex.: Fachada da loja"
                    required
                    maxLength={80}
                    pattern=".*\S.*"
                  />
                </label>
                <label>
                  Serviço
                  <select name="servico" required defaultValue="">
                    <option value="" disabled>
                      Escolha o serviço
                    </option>
                    {servicos.map((s) => (
                      <option key={s.slug} value={s.slug}>
                        {s.nome}
                      </option>
                    ))}
                  </select>
                </label>
                <p className="note">
                  Use fotos autorizadas. Confira se há pessoas, placas ou
                  telefones visíveis. A localização do arquivo será removida.
                </p>
                <button disabled={busy || !photo} className="gold">
                  Publicar no site
                </button>
              </form>
              <div className="row">
                <h2>Publicadas aqui ({info.fotos.length})</h2>
                <a href="/#portfolio" target="_blank" rel="noreferrer">
                  Ver no site ↗
                </a>
              </div>
              {!info.fotos.length && <p>Nenhuma foto enviada pelo painel.</p>}
              {info.fotos.map((f) => (
                <div className="box posted" key={f.id}>
                  <Image
                    unoptimized
                    width={68}
                    height={68}
                    src={"/api/jack/foto?id=" + f.id}
                    alt=""
                  />
                  <div>
                    <strong>{f.title}</strong>
                    <p>{servicos.find((s) => s.slug === f.service)?.nome}</p>
                  </div>
                  <button
                    disabled={busy}
                    onClick={() => {
                      if (
                        confirm(
                          "Retirar “" +
                            f.title +
                            "” do site? A foto será excluída do painel.",
                        )
                      )
                        void run(async () => {
                          await api("retirar", { id: f.id });
                          await load(days);
                          tell("Foto retirada do site.");
                        });
                    }}
                  >
                    <Trash2 size={18} />
                    Retirar
                  </button>
                </div>
              ))}
            </>
          )}
        </>
      )}
    </div>
  );
}
