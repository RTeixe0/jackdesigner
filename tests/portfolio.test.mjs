import assert from "node:assert/strict";
import { readFileSync, statSync } from "node:fs";
import test from "node:test";

test("cada item do portfólio aponta para uma imagem local não vazia", () => {
  const items = JSON.parse(
    readFileSync(new URL("../data/portfolio.json", import.meta.url), "utf8"),
  );
  assert.ok(items.length > 0);
  for (const { file_name } of items) {
    const image = statSync(
      new URL(`../public/portfolio/${file_name}`, import.meta.url),
    );
    assert.ok(image.isFile() && image.size > 0, file_name);
  }
});

test("projetos, serviços e imagens mantêm referências válidas", async () => {
  const { projetos, servicos, opcoes } = await import("../data/catalogo.ts");
  for (const grupo of [projetos, servicos]) {
    assert.equal(new Set(grupo.map((item) => item.slug)).size, grupo.length);
    for (const item of grupo)
      assert.match(item.slug, /^[a-z0-9]+(-[a-z0-9]+)*$/);
  }
  for (const projeto of projetos) {
    assert.ok(
      servicos.some((s) => s.slug === projeto.servico),
      projeto.slug,
    );
    assert.ok(projeto.alt && projeto.nome && projeto.texto, projeto.slug);
    const foto = statSync(new URL("../public" + projeto.foto, import.meta.url));
    assert.ok(foto.isFile() && foto.size > 0, projeto.foto);
  }
  for (const servico of servicos) {
    assert.ok(opcoes[servico.slug]);
    assert.ok(
      projetos.some(
        (p) => p.slug === servico.exemplo && p.servico === servico.slug,
      ),
      servico.slug,
    );
  }
});

test("os nove vídeos têm versões WebM e MP4", () => {
  for (let i = 1; i <= 9; i++)
    for (const ext of ["webm", "mp4"]) {
      const video = statSync(
        new URL(`../public/portfolio/v${i}.${ext}`, import.meta.url),
      );
      assert.ok(video.isFile() && video.size > 0);
    }
});
