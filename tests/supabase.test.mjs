import { test } from "node:test";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { PGlite } from "@electric-sql/pglite";
test("Postgres isolado: migração, RLS, grants e contadores", async () => {
  const pg = new PGlite();
  try {
    await pg.exec(`create role anon; create role authenticated; create role service_role bypassrls;
 create schema storage;
 create table storage.buckets(id text primary key,name text,public boolean,file_size_limit bigint,allowed_mime_types text[]);`);
    await pg.exec(
      readFileSync(
        new URL(
          "../supabase/migrations/20261219220841_jack_painel.sql",
          import.meta.url,
        ),
        "utf8",
      ),
    );
    const single = async (sql) => (await pg.query(sql)).rows[0];
    assert.equal(
      (
        await single(
          "select count(*) n from pg_class where relname like 'jd_%' and relrowsecurity",
        )
      ).n,
      4,
    );
    assert.deepEqual(
      await single(
        "select public,file_size_limit,allowed_mime_types from storage.buckets where id='jd-webp'",
      ),
      {
        public: false,
        file_size_limit: 750000,
        allowed_mime_types: ["image/webp"],
      },
    );
    for (const role of ["anon", "authenticated"]) {
      await pg.exec("set role " + role);
      for (const table of ["jd_session", "jd_photo", "jd_daily", "jd_limits"])
        await assert.rejects(
          pg.query("select * from " + table),
          /permission denied/,
        );
      await assert.rejects(
        pg.query("select jd_count('visita')"),
        /permission denied/,
      );
      await assert.rejects(
        pg.query("select jd_hit('x',1)"),
        /permission denied/,
      );
      await pg.exec("reset role");
    }
    await pg.exec("set role service_role");
    await pg.exec(`insert into jd_session values(repeat('a',64),100); delete from jd_session where expires<200;
 insert into jd_photo(id,title,service) values('00000000-0000-4000-a000-000000000001','Loja','letras-caixa');`);
    assert.equal(
      (await single("select published from jd_photo")).published,
      false,
    );
    await pg.exec(
      "update jd_photo set published=true returning id; delete from jd_photo where published",
    );
    await assert.rejects(
      pg.query("update jd_photo set title='troca'"),
      /permission denied/,
    );
    for (let n = 1; n <= 3; n++) {
      assert.equal(
        (await single("select jd_hit(repeat('b',64),4102444800000) n")).n,
        n,
      );
      await pg.query("select jd_count('visita')");
    }
    assert.equal(
      (await single("select total from jd_daily where kind='visita'")).total,
      3,
    );
    await assert.rejects(
      pg.query("select jd_count('invalido')"),
      /check constraint/,
    );
  } finally {
    await pg.close();
  }
});
