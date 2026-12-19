import assert from "node:assert/strict";
import { readFileSync, statSync } from "node:fs";
import test from "node:test";

test("cada item do portfólio aponta para uma imagem local não vazia", () => {
  const items = JSON.parse(readFileSync(new URL("../data/portfolio.json", import.meta.url), "utf8"));
  assert.ok(items.length > 0);
  for (const { file_name } of items) {
    const image = statSync(new URL(`../public/portfolio/${file_name}`, import.meta.url));
    assert.ok(image.isFile() && image.size > 0, file_name);
  }
});
