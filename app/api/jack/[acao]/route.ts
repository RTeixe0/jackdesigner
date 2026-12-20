import {
  photos,
  readPhoto,
  totals,
  revoke,
  revokeAccount,
  count,
  removePhoto,
  publish,
} from "@/lib/painel-dados";
import {
  emailReady,
  byEmail,
  authenticate,
  requestReset,
} from "@/lib/painel-auth";
import { after, NextResponse, type NextRequest } from "next/server";
import { randomUUID } from "node:crypto";
import sharp from "sharp";
import {
  configured,
  accountPrefix,
  oldReady,
  local,
  origin,
  cookie,
  lifetime,
  session,
  valid,
  limited,
  issue,
  day,
} from "@/lib/painel";
import { servicos } from "@/data/catalogo";

export const dynamic = "force-dynamic";
type Context = { params: Promise<{ acao: string }> };
const headers = {
  "Cache-Control": "private, no-store",
  "X-Robots-Tag": "noindex, nofollow",
  "X-Content-Type-Options": "nosniff",
};
function json(data: unknown, status = 200) {
  return NextResponse.json(data, { headers, status });
}
const fail = (erro: string, status = 400) => json({ erro }, status);
const unavailable = () =>
  fail("Painel indisponível. Tente novamente mais tarde.", 503);
const denied = () => fail("Entre para continuar.", 401);
const busy = () => fail("Muitas tentativas. Aguarde alguns minutos.", 429);
const isId = (id: string) => /^[a-f0-9-]{36}$/.test(id);
function allowed(req: NextRequest) {
  return configured && req.headers.get("host") === new URL(origin).host;
}
export async function GET(req: NextRequest, ctx: Context) {
  try {
    const { acao } = await ctx.params;
    if (!allowed(req)) return acao === "galeria" ? json([]) : unavailable();
    const q = req.nextUrl.searchParams;
    if (acao === "galeria") return json(await photos());
    if (acao === "foto") {
      const id = q.get("id") ?? "";
      if (!isId(id)) return fail("Foto não encontrada.", 404);
      const image = await readPhoto(id);
      if (!image) return fail("Foto não encontrada.", 404);
      return new Response(new Uint8Array(image), {
        headers: { ...headers, "Content-Type": "image/webp" },
      });
    }
    if (acao === "google") {
      if (req.headers.get("x-jack") !== "1" || !(await session(req)))
        return denied();
      const { dashboard } = await import("@/lib/google-relatorios");
      return json(await dashboard(day()));
    }
    if (acao !== "resumo") return fail("Não encontrado.", 404);
    if (!(await session(req))) return denied();
    const n = Number(q.get("dias") ?? 7);
    if (![1, 7, 30, 90].includes(n)) return fail("Período inválido.");
    return json({
      local,
      desde: day(n - 1),
      ate: day(),
      totais: await totals(day(n - 1), day()),
      fotos: await photos(),
    });
  } catch {
    return unavailable();
  }
}
export async function POST(req: NextRequest, ctx: Context) {
  try {
    const { acao } = await ctx.params;
    if (!allowed(req)) return unavailable();
    if (
      req.headers.get("origin") !== origin ||
      req.headers.get("x-jack") !== "1"
    )
      return fail("Origem inválida.", 403);
    const login = ["entrar", "recuperar", "redefinir"].includes(acao);
    const sid = login ? null : await session(req);
    if (!login && acao !== "evento" && !sid) return denied();
    const limit = acao === "publicar" ? 3300000 : login ? 2048 : 512;
    if (Number(req.headers.get("content-length")) > limit)
      return fail("Tamanho inválido.", 413);
    // O encaminhamento HTTP pode omitir Content-Length. Limite também o fluxo recebido.
    const reader = req.body?.getReader();
    if (!reader) return fail("Dados ausentes.");
    const chunks: Buffer[] = [];
    let size = 0;
    for (;;) {
      const { value, done } = await reader.read();
      if (done) break;
      size += value.byteLength;
      if (size > limit) {
        await reader.cancel();
        return fail("Tamanho inválido.", 413);
      }
      chunks.push(Buffer.from(value));
    }
    const payload = new Response(new Uint8Array(Buffer.concat(chunks)), {
      headers: { "Content-Type": req.headers.get("content-type") ?? "" },
    });
    if (
      acao !== "publicar" &&
      req.headers.get("content-type") !== "application/json"
    )
      return fail("Formato inválido.");
    if (login) {
      const body = await payload.json().catch(() => null);
      const email =
        typeof body?.email === "string"
          ? body.email.trim().toLowerCase().slice(0, 320)
          : "";
      const account = byEmail(email);
      if (acao === "recuperar") {
        if (!emailReady) return denied();
        // A resposta independe da existência da conta e do tempo de entrega.
        if (
          !(await limited(req, "pedir", 5, 900)) &&
          !(await limited(req, "email", 2, 900, email))
        ) {
          after(async () => {
            if (account) await requestReset(account).catch(() => {});
          });
        }
        return json({ ok: true }, 202);
      }
      const password = body?.senha;
      const reset = acao === "redefinir";
      if (await limited(req, reset ? "codigo" : "login", reset ? 6 : 8, 600))
        return busy();
      if (
        email &&
        (await limited(
          req,
          reset ? "codigo-conta" : "login-conta",
          reset ? 8 : 15,
          900,
          email,
        ))
      )
        return busy();
      const invalid = () =>
        fail(
          reset
            ? "Confira o código e a nova senha ou solicite outro código."
            : "Não foi possível entrar. Confira os dados.",
          401,
        );
      if (typeof password !== "string" || !password || password.length > 256)
        return invalid();
      if (reset) {
        if (
          !account ||
          password.length < 12 ||
          typeof body.codigo !== "string" ||
          !/^\d{6,10}$/.test(body.codigo)
        )
          return invalid();
        if (!(await authenticate(account, password, body.codigo)))
          return invalid();
        await revokeAccount(accountPrefix(account));
        return json({ ok: true });
      }
      if (body.email === undefined) {
        if (!oldReady || !valid(password)) return invalid();
      } else if (!account || !(await authenticate(account, password)))
        return invalid();
      const r = json({ ok: true });
      r.cookies.set(cookie, await issue(account), {
        httpOnly: true,
        sameSite: "strict",
        secure: !local,
        path: "/",
        maxAge: lifetime,
      });
      return r;
    }

    if (acao === "evento") {
      const body = await payload.json();
      if (!["visita", "orcamento", "whatsapp"].includes(body?.tipo))
        return fail("Evento inválido.");
      if (sid) return json({ ok: true });
      if (await limited(req, "evento", 60, 60)) return busy();
      await count(day(), body.tipo);
      return json({ ok: true });
    }
    if (!sid) return denied();
    if (acao === "sair") {
      await revoke(sid);
      const r = json({ ok: true });
      r.cookies.set(cookie, "", {
        httpOnly: true,
        sameSite: "strict",
        secure: !local,
        path: "/",
        maxAge: 0,
      });
      return r;
    }
    if (acao === "retirar") {
      const { id } = await payload.json();
      if (typeof id !== "string" || !isId(id))
        return fail("Selecione uma foto.");
      return (await removePhoto(id))
        ? json({ ok: true })
        : fail("Foto não encontrada.", 404);
    }
    if (acao !== "publicar") return fail("Não encontrado.", 404);
    if (!req.headers.get("content-type")?.startsWith("multipart/form-data;"))
      return fail("Use o seletor de fotos.");
    const form = await payload.formData();
    const file = form.get("foto"),
      service = form.get("servico"),
      title = String(form.get("titulo") ?? "")
        .trim()
        .replace(/\s+/g, " ");
    if (
      !title ||
      title.length > 80 ||
      !servicos.some((s) => s.slug === service) ||
      typeof service !== "string"
    )
      return fail("Confira o título e o serviço.");
    if (
      !(file instanceof File) ||
      file.type !== "image/jpeg" ||
      file.size > 3200000
    )
      return fail("Escolha uma foto JPEG ou HEIC.");
    let image: Buffer;
    try {
      const source = sharp(Buffer.from(await file.arrayBuffer()), {
        limitInputPixels: 20000000,
        failOn: "warning",
      });
      const meta = await source.metadata();
      if (meta.format !== "jpeg" || Math.min(meta.width, meta.height) < 120)
        throw Error();
      image = await source
        .rotate()
        .resize({
          width: 1600,
          height: 1600,
          fit: "inside",
          withoutEnlargement: true,
        })
        .webp({ quality: 82 })
        .toBuffer();
      if (image.length > 750000)
        image = await sharp(image)
          .resize({ width: 1200, height: 1200, fit: "inside" })
          .webp({ quality: 72 })
          .toBuffer();
    } catch {
      return fail("Foto inválida ou pequena demais. Escolha outra.");
    }
    if (image.length > 750000)
      return fail("Foto muito grande. Experimente recortar a imagem.");
    const id = randomUUID();
    await publish(id, title, service, image);
    return json({ id }, 201);
  } catch {
    return unavailable();
  }
}
