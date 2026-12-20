import "server-only";
import { createClient, type SupabaseClient } from "@supabase/supabase-js";
import type { DatabaseSync } from "node:sqlite";

export const local = !process.env.VERCEL && process.env.JACK_LOCAL === "1";
const file = process.env.JACK_LOCAL_DB;
const url = process.env.SUPABASE_URL;
const key = process.env.SUPABASE_SECRET_KEY;
export const storageReady = local
  ? !!file?.startsWith("file:/")
  : process.env.VERCEL_ENV === "production" &&
    /^https:\/\/[a-z0-9]+\.supabase\.co\/?$/.test(url ?? "") &&
    !!key?.startsWith("sb_secret_");

let client: SupabaseClient | undefined;
function server() {
  if (local || !storageReady) throw Error("Supabase indisponível");
  return (client ??= createClient(url!, key!, {
    auth: {
      persistSession: false,
      autoRefreshToken: false,
      detectSessionInUrl: false,
    },
    global: {
      fetch: (input, init) =>
        fetch(input, {
          ...init,
          cache: "no-store",
          signal: AbortSignal.timeout(10000),
        }),
    },
  }));
}
let sqlite: DatabaseSync | undefined;
function db() {
  if (!local || !storageReady) throw Error("Prévia desativada");
  if (sqlite) return sqlite;
  const { DatabaseSync } = process.getBuiltinModule(
    "node:sqlite",
  ) as typeof import("node:sqlite");
  const conn = new DatabaseSync(new URL(file!));
  conn.exec(`
 CREATE TABLE IF NOT EXISTS jd_session (id TEXT PRIMARY KEY, expires INTEGER NOT NULL);
 CREATE TABLE IF NOT EXISTS jd_photo (id TEXT PRIMARY KEY, title TEXT NOT NULL, service TEXT NOT NULL, created INTEGER NOT NULL, image BLOB NOT NULL);
 CREATE TABLE IF NOT EXISTS jd_daily (day TEXT NOT NULL, kind TEXT NOT NULL,total INTEGER NOT NULL, PRIMARY KEY(day,kind));
 CREATE TABLE IF NOT EXISTS jd_limits (bucket TEXT PRIMARY KEY, until_ms INTEGER NOT NULL,total INTEGER NOT NULL);`);
  return (sqlite = conn);
}
export async function active(id: string) {
  if (local)
    return !!db()
      .prepare("select 1 from jd_session where id=? and expires>?")
      .get(id, Date.now());
  const { data } = await server()
    .from("jd_session")
    .select("id")
    .eq("id", id)
    .gt("expires", Date.now())
    .maybeSingle()
    .throwOnError();
  return !!data;
}
export async function saveSession(id: string, expires: number) {
  if (local) {
    db().prepare("delete from jd_session where expires<=?").run(Date.now());
    db().prepare("insert into jd_session values (?,?)").run(id, expires);
    return;
  }
  const table = server().from("jd_session");
  await table.delete().lte("expires", Date.now()).throwOnError();
  await server().from("jd_session").insert({ id, expires }).throwOnError();
}
export async function revoke(id: string) {
  if (local) db().prepare("delete from jd_session where id=?").run(id);
  else await server().from("jd_session").delete().eq("id", id).throwOnError();
}
export async function hit(bucket: string, until: number) {
  if (local) {
    db().prepare("delete from jd_limits where until_ms<=?").run(Date.now());
    return Number(
      db()
        .prepare(
          "insert into jd_limits values (?,?,1) on conflict(bucket) do update set total=total+1 returning total",
        )
        .get(bucket, until)?.total,
    );
  }
  const { data } = await server()
    .rpc("jd_hit", { p_bucket: bucket, p_until: until })
    .throwOnError();
  if (!Number.isSafeInteger(data)) throw Error("Contador ausente");
  return Number(data);
}
export async function count(day: string, kind: string) {
  if (local)
    db()
      .prepare(
        "insert into jd_daily values (?,?,1) on conflict(day,kind) do update set total=total+1",
      )
      .run(day, kind);
  else await server().rpc("jd_count", { p_kind: kind }).throwOnError();
}
export async function totals(start: string, end: string) {
  const rows = local
    ? db()
        .prepare("select kind,total from jd_daily where day between ? and ?")
        .all(start, end)
    : (
        await server()
          .from("jd_daily")
          .select("kind,total")
          .gte("day", start)
          .lte("day", end)
          .throwOnError()
      ).data;
  const values: Record<string, number> = {};
  for (const r of rows) {
    const k = String(r.kind);
    values[k] = (values[k] ?? 0) + Number(r.total);
  }
  return values;
}
export async function photos() {
  if (local)
    return db()
      .prepare("select id,title,service from jd_photo order by created desc")
      .all();
  const items = [];
  for (let offset = 0; ; offset += 500) {
    const { data } = await server()
      .from("jd_photo")
      .select("id,title,service")
      .eq("published", true)
      .order("created", { ascending: false })
      .order("id")
      .range(offset, offset + 499)
      .throwOnError();
    items.push(...data);
    if (data.length < 500) return items;
  }
}
const storage = () => server().storage.from("jd-webp");
export async function readPhoto(id: string) {
  if (local)
    return db().prepare("select image from jd_photo where id=?").get(id)
      ?.image as Uint8Array | undefined;
  const { data } = await server()
    .from("jd_photo")
    .select("id")
    .eq("id", id)
    .eq("published", true)
    .maybeSingle()
    .throwOnError();
  if (!data) return;
  const image = await storage().download(id + ".webp");
  if (image.error) throw image.error;
  return new Uint8Array(await image.data.arrayBuffer());
}
export async function publish(
  id: string,
  title: string,
  service: string,
  image: Buffer,
) {
  if (local) {
    db()
      .prepare("insert into jd_photo values (?,?,?,?,?)")
      .run(id, title, service, Date.now(), image);
    return;
  }
  const sb = server();
  // O registro começa invisível e só aparece depois da gravação completa.
  await sb.from("jd_photo").insert({ id, title, service }).throwOnError();
  const upload = await storage().upload(id + ".webp", image, {
    contentType: "image/webp",
    upsert: false,
    cacheControl: "0",
  });
  if (upload.error) {
    await sb
      .from("jd_photo")
      .delete()
      .eq("id", id)
      .eq("published", false)
      .throwOnError();
    throw upload.error;
  }
  try {
    await sb
      .from("jd_photo")
      .update({ published: true })
      .eq("id", id)
      .select("id")
      .single()
      .throwOnError();
  } catch (e) {
    // Uma resposta perdida não implica falha da transação. Só limpar se ainda estiver oculto.
    const { data } = await sb
      .from("jd_photo")
      .select("published")
      .eq("id", id)
      .maybeSingle()
      .throwOnError();
    if (data?.published) return;
    await removePhoto(id);
    throw e;
  }
}
export async function removePhoto(id: string) {
  if (local)
    return !!db().prepare("delete from jd_photo where id=?").run(id).changes;
  const sb = server();
  const { data } = await sb
    .from("jd_photo")
    .update({ published: false })
    .eq("id", id)
    .select("id")
    .maybeSingle()
    .throwOnError();
  if (!data) return false;
  const removed = await storage().remove([id + ".webp"]);
  if (removed.error) throw removed.error;
  await sb.from("jd_photo").delete().eq("id", id).throwOnError();
  return true;
}

export async function revokeAccount(prefix: string) {
  if (!/^[a-f0-9]{24}$/.test(prefix)) throw Error("Identificador inválido");
  if (local)
    db()
      .prepare("delete from jd_session where id like ?")
      .run(prefix + "%");
  else
    await server()
      .from("jd_session")
      .delete()
      .like("id", prefix + "%")
      .throwOnError();
}
