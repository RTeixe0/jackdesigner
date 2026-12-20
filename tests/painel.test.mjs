import test from "node:test";
import assert from "node:assert/strict";
import { spawn } from "node:child_process";
import { once } from "node:events";
import { randomBytes, createHash } from "node:crypto";
import { mkdtemp, rm } from "node:fs/promises";
import { tmpdir } from "node:os";
import { join } from "node:path";
import sharp from "sharp";
const origin = "http://127.0.0.1:3158",
  base = origin + "/api/jack/";
const senha = randomBytes(24).toString("base64url");
const headers = { origin, "x-jack": "1" };
function post(path, data, cookie = "", source = origin) {
  const form = data instanceof FormData;
  return fetch(base + path, {
    method: "POST",
    headers: {
      ...headers,
      origin: source,
      cookie,
      ...(form ? {} : { "Content-Type": "application/json" }),
    },
    body: form ? data : JSON.stringify(data),
  });
}
test("painel com banco temporário e sem acesso a produção", async () => {
  const dir = await mkdtemp(join(tmpdir(), "jd-test-"));
  let child;
  async function stop() {
    if (child && child.exitCode === null && child.signalCode === null) {
      const exit = once(child, "exit");
      child.kill();
      await exit;
    }
  }
  async function start(configured) {
    const env = {
      ...process.env,
      NEXT_TELEMETRY_DISABLED: "1",
      JACK_AUTH_MODE: "atual",
      JACK_LOCAL: configured ? "1" : "0",
      JACK_LOCAL_DB: "file:" + join(dir, "teste.db"),
      JACK_OWNER_HASH: configured
        ? createHash("sha256").update(senha).digest("hex")
        : "",
      SUPABASE_URL: "",
      SUPABASE_SECRET_KEY: "",
    };
    delete env.VERCEL;
    child = spawn(
      process.execPath,
      [
        "node_modules/next/dist/bin/next",
        "start",
        "-H",
        "127.0.0.1",
        "-p",
        "3158",
      ],
      { env, stdio: ["ignore", "pipe", "inherit"] },
    );
    await new Promise((resolve, reject) => {
      const timer = setTimeout(
        () => reject(Error("Servidor indisponível")),
        15000,
      );
      child.once("exit", () => {
        clearTimeout(timer);
        reject(Error("Use a porta 3158 livre."));
      });
      child.stdout.on("data", (d) => {
        if (d.toString().includes("Ready")) {
          clearTimeout(timer);
          resolve();
        }
      });
    });
  }
  try {
    await start(false);
    assert.equal((await post("entrar", { senha })).status, 503);
    await stop();
    await start(true);
    assert.equal((await fetch(base + "resumo")).status, 401);
    for (const path of ["publicar", "retirar", "sair"])
      assert.equal((await post(path, {})).status, 401);
    assert.equal((await post("entrar", { senha: "errada" })).status, 401);
    assert.equal(
      (await post("entrar", { senha }, "", "https://example.org")).status,
      403,
    );
    const login = await post("entrar", { senha });
    assert.equal(login.status, 200);
    const raw = login.headers.get("set-cookie");
    assert.match(raw, /HttpOnly/i);
    assert.match(raw, /SameSite=strict/i);
    const cookie = raw.split(";")[0];
    const summary = async () =>
      (await fetch(base + "resumo?dias=7", { headers: { cookie } })).json();
    assert.deepEqual((await summary()).totais, {});
    for (const tipo of ["visita", "whatsapp", "orcamento"])
      assert.equal((await post("evento", { tipo })).status, 200);
    await post("evento", { tipo: "visita" }, cookie);
    assert.deepEqual((await summary()).totais, {
      visita: 1,
      whatsapp: 1,
      orcamento: 1,
    });
    const form = new FormData();
    form.set("titulo", "Teste isolado");
    form.set("servico", "letras-caixa");
    form.set(
      "foto",
      new Blob(["sem imagem"], { type: "image/jpeg" }),
      "teste.jpg",
    );
    assert.equal((await post("publicar", form, cookie)).status, 400);
    const jpeg = await sharp({
      create: { width: 500, height: 300, channels: 3, background: "gold" },
    })
      .withExif({ IFD0: { Artist: "privado" } })
      .jpeg()
      .toBuffer();
    form.set("foto", new Blob([jpeg], { type: "image/jpeg" }), "teste.jpg");
    const published = await post("publicar", form, cookie);
    assert.equal(published.status, 201);
    const { id } = await published.json();
    await stop();
    await start(true);
    assert.equal((await summary()).fotos[0].id, id);
    assert.equal((await summary()).totais.visita, 1);
    const gallery = await (await fetch(base + "galeria")).json();
    assert.deepEqual(gallery, [
      { id, title: "Teste isolado", service: "letras-caixa" },
    ]);
    const src = base + "foto?id=" + id;
    const metadata = await sharp(
      Buffer.from(await (await fetch(src)).arrayBuffer()),
    ).metadata();
    assert.equal(metadata.format, "webp");
    assert.ok(!metadata.exif && !metadata.xmp && !metadata.iptc);
    assert.equal(
      (await post("retirar", { id }, cookie, "https://example.org")).status,
      403,
    );
    assert.equal((await post("retirar", { id }, cookie)).status, 200);
    assert.equal((await fetch(src)).status, 404);
    assert.deepEqual((await summary()).fotos, []);
    assert.equal((await post("sair", {}, cookie)).status, 200);
    assert.equal(
      (await fetch(base + "resumo", { headers: { cookie } })).status,
      401,
    );
  } finally {
    await stop();
    await rm(dir, { recursive: true, force: true });
  }
});
