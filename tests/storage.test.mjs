import assert from "node:assert/strict";
import test from "node:test";
import { randomUUID, randomBytes } from "node:crypto";

test("SDK isolado: o Storage só entrega a foto após publicar e perde acesso na retirada", async (t) => {
  const id = randomUUID(),
    image = Buffer.from("webp-fixture");
  const key = "sb_secret_" + randomBytes(32).toString("hex");
  Object.assign(process.env, {
    VERCEL: "1",
    VERCEL_ENV: "production",
    SUPABASE_URL: "https://isolado.supabase.co",
    SUPABASE_SECRET_KEY: key,
  });
  let published = false,
    stored = false,
    record = false,
    downloads = 0,
    fail = false;
  t.mock.method(globalThis, "fetch", async (input, init) => {
    const request = new Request(input, init);
    const url = new URL(request.url);
    assert.equal(url.origin, "https://isolado.supabase.co");
    assert.equal(request.headers.get("apikey"), key);
    const method = request.method;
    if (url.pathname === "/rest/v1/jd_photo") {
      if (method === "POST") {
        record = true;
        return new Response(null, { status: 201 });
      }
      if (method === "DELETE") {
        record = false;
        return new Response(null, { status: 204 });
      }
      if (method === "PATCH") {
        published = (await request.json()).published;
        if (published) assert(stored);
        return Response.json(
          request.headers.get("accept")?.includes("object") ? { id } : [{ id }],
        );
      }
      if (method === "GET")
        return Response.json(published && record ? [{ id }] : []);
    }
    if (url.pathname.startsWith("/storage/v1/object/")) {
      assert.equal(url.pathname.split("/")[4], "jd-webp");
      if (method === "POST") {
        if (fail)
          return Response.json({ message: "indisponível" }, { status: 400 });
        assert.equal(request.headers.get("content-type"), "image/webp");
        assert.deepEqual(Buffer.from(await request.arrayBuffer()), image);
        stored = true;
        return Response.json({ Key: id + ".webp" });
      }
      if (method === "GET") {
        downloads++;
        assert(published && stored);
        return new Response(image, {
          headers: { "Content-Type": "image/webp" },
        });
      }
      if (method === "DELETE") {
        assert(!published);
        stored = false;
        return Response.json([]);
      }
    }
    throw Error("Rota inesperada: " + url.pathname);
  });
  const api = await import("../lib/painel-dados.ts");
  assert.equal(await api.readPhoto(id), undefined);
  assert.equal(downloads, 0);
  await api.publish(id, "Teste", "letras-caixa", image);
  assert.deepEqual(Buffer.from(await api.readPhoto(id)), image);
  assert.equal(downloads, 1);
  await api.removePhoto(id);
  assert(!record && !stored && !published);
  assert.equal(await api.readPhoto(id), undefined);
  assert.equal(downloads, 1);
  fail = true;
  await assert.rejects(api.publish(id, "Teste", "letras-caixa", image));
  assert(!record && !stored && !published);
});
