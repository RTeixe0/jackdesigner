import test from "node:test";
import assert from "node:assert/strict";
import { randomUUID } from "node:crypto";
import { fixture, base } from "./auth-fixture.mjs";
import sharp from "sharp";
const endpoint = base + "/api/jack/";
const get = (cookie) => fetch(endpoint + "resumo", { headers: { cookie } });
function post(action, data, cookie = "", origin = base) {
  const isForm = data instanceof FormData;
  return fetch(endpoint + action, {
    method: "POST",
    headers: {
      cookie,
      origin,
      "x-jack": "1",
      ...(isForm ? {} : { "Content-Type": "application/json" }),
    },
    body: isForm ? data : JSON.stringify(data),
  });
}
async function login(data) {
  const r = await post("entrar", data);
  assert.equal(r.status, 200);
  assert.deepEqual(await r.json(), { ok: true });
  return r.headers.get("set-cookie").split(";")[0];
}
test("Transição, autorização dos dois perfis, recuperação e corte definitivo", async () => {
  const { accounts, start, close, old, tokens, expire } = await fixture();
  const [owner, admin, other] = accounts;
  const credentials = (a) => ({ email: a.email, senha: a.password });
  try {
    await start("atual");
    const google = (cookie) =>
      fetch(endpoint + "google", { headers: { cookie, "x-jack": "1" } });
    assert.equal((await google("")).status, 401);
    const legacy = await login({ senha: old });
    assert.equal((await google(legacy)).status, 200);
    await start("transicao");
    assert.equal((await get(legacy)).status, 200);
    const oldLogin = await login({ senha: old });
    const html = await (await fetch(base + "/painel")).text();
    assert.ok(
      !html.includes(owner.email) &&
        !html.includes(admin.id) &&
        !html.includes(old),
    );
    const ownerCookie = await login(credentials(owner)),
      adminCookie = await login(credentials(admin));
    assert.equal((await get(ownerCookie)).status, 200);
    assert.equal((await get(adminCookie)).status, 200);
    await start("supabase");
    for (const c of [legacy, oldLogin, ownerCookie.replace("o.", "a.")])
      assert.equal((await get(c)).status, 401);
    assert.equal((await post("entrar", { senha: old })).status, 401);
    assert.equal((await post("entrar", credentials(other))).status, 401);
    assert.equal((await post("recuperar", { email: other.email })).status, 202);
    assert.equal(
      (
        await post(
          "recuperar",
          { email: owner.email },
          "",
          "https://example.org",
        )
      ).status,
      403,
    );
    assert.equal(other.used, 0);
    owner.verified = false;
    assert.equal((await get(ownerCookie)).status, 401);
    assert.equal((await post("entrar", credentials(owner))).status, 401);
    owner.verified = true;
    admin.banned = new Date(Date.now() + 60000).toISOString();
    assert.equal((await get(adminCookie)).status, 401);
    delete admin.banned;
    const saved = admin.id;
    admin.id = randomUUID();
    assert.equal((await post("entrar", credentials(admin))).status, 401);
    assert.equal((await get(adminCookie)).status, 401);
    admin.id = saved;
    for (const [a, cookie] of [
      [owner, ownerCookie],
      [admin, adminCookie],
    ]) {
      assert.equal((await get(cookie)).status, 200);
      const report = await google(cookie);
      assert.equal(report.status, 200);
      assert.match(report.headers.get("cache-control"), /private, no-store/);
      assert.deepEqual(await report.json(), {});
      const form = new FormData();
      form.set("titulo", "Teste");
      form.set("servico", "letras-caixa");
      const file = await sharp({
        create: { width: 300, height: 240, channels: 3, background: "gold" },
      })
        .jpeg()
        .toBuffer();
      form.set("foto", new Blob([file], { type: "image/jpeg" }), "teste.jpg");
      const pub = await post("publicar", form, cookie);
      assert.equal(pub.status, 201);
      assert.equal(
        (await post("retirar", { id: (await pub.json()).id }, cookie)).status,
        200,
      );
      const recover = await post("recuperar", {
        email: a.email,
        redirectTo: "https://example.org/",
      });
      assert.equal(recover.status, 202);
      assert.deepEqual(await recover.json(), { ok: true });
      for (let i = 0; i < 50 && !a.code; i++)
        await new Promise((r) => setTimeout(r, 40));
      assert.ok(a.code);
      const payload = { email: a.email, codigo: a.code, senha: randomUUID() };
      assert.equal(
        (await post("redefinir", { ...payload, codigo: "000000" })).status,
        401,
      );
      const changed = await post("redefinir", payload);
      assert.equal(changed.status, 200);
      assert.equal(changed.headers.get("set-cookie"), null);
      assert.equal((await get(cookie)).status, 401);
      assert.equal((await post("redefinir", payload)).status, 401);
      const next = await login({ email: a.email, senha: payload.senha });
      assert.equal((await post("sair", {}, next)).status, 200);
      assert.equal((await get(next)).status, 401);
      assert.equal((await google(next)).status, 401);
    }
    const expiring = await login(credentials(admin));
    expire();
    assert.equal((await get(expiring)).status, 401);
    assert.equal(tokens.size, 0);
    let blocked = false;
    for (let i = 0; i < 10; i++) {
      const attempt = await post("entrar", { senha: old });
      if (attempt.status === 429) {
        blocked = true;
        break;
      }
      assert.equal(attempt.status, 401);
    }
    assert.ok(blocked);
    await start("supabase", { JACK_ADMIN_ID: owner.id });
    assert.equal((await post("entrar", { senha: old })).status, 503);
    await start("transicao", { JACK_ADMIN_EMAIL: "" });
    await login({ senha: old });
  } finally {
    await close();
  }
});
