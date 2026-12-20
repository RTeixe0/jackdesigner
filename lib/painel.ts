import "server-only";
import {
  type Account,
  legacy,
  emailReady,
  byTag,
  stillAllowed,
} from "./painel-auth";

import { local, storageReady, active, hit, saveSession } from "./painel-dados";
export { local } from "./painel-dados";
import { createHash, randomBytes, timingSafeEqual } from "node:crypto";
import type { NextRequest } from "next/server";
import { site } from "@/data/catalogo";

export const origin = local ? "http://127.0.0.1:3158" : site;
export const cookie = local ? "jack-local" : "__Host-jack";
const digest = legacy ? (process.env.JACK_OWNER_HASH ?? "") : "";
export const oldReady = legacy && /^[a-f0-9]{64}$/.test(digest);
export const configured = storageReady && (oldReady || emailReady);
function hash(value: string) {
  return createHash("sha256").update(value).digest("hex");
}
export function valid(key: string) {
  return (
    oldReady &&
    /^[A-Za-z0-9_-]{32}$/.test(key) &&
    timingSafeEqual(Buffer.from(hash(key)), Buffer.from(digest))
  );
}
export function accountPrefix(a: Account) {
  return hash("account:" + a.id).slice(0, 24);
}
function tokenId(token: string, a?: Account) {
  return a
    ? accountPrefix(a) +
        hash([a.role, a.id, a.email, token].join(":")).slice(0, 40)
    : hash(digest + ":" + token);
}
export async function session(req: NextRequest) {
  const t = req.cookies.get(cookie)?.value;
  if (!t) return null;
  const account = /^[oa]\.[0-9a-f]{64}$/.test(t) ? byTag(t[0]) : undefined;
  if (!account && (!oldReady || !/^[a-f0-9]{64}$/.test(t))) return null;
  const id = tokenId(t, account);
  if (!(await active(id))) return null;
  if (account && !(await stillAllowed(account))) return null;
  return id;
}
export const lifetime = 60 * 60 * 24 * 7;
export async function issue(account?: Account) {
  if (!account && !oldReady) throw Error("Acesso desativado");
  const token =
    (account ? account.role[0] + "." : "") + randomBytes(32).toString("hex");
  await saveSession(tokenId(token, account), Date.now() + lifetime * 1000);
  return token;
}
export async function limited(
  req: NextRequest,
  kind: string,
  max: number,
  seconds: number,
  identity?: string,
) {
  const now = Date.now(),
    window = seconds * 1000;
  const ip = local
    ? "local"
    : (req.headers.get("x-vercel-forwarded-for")?.split(",")[0] ?? "unknown");
  const salt = local ? digest : process.env.SUPABASE_SECRET_KEY;
  const bucket = hash(
    [salt, kind, identity ?? ip, Math.floor(now / window)].join(":"),
  );
  return (await hit(bucket, now + window)) > max;
}
export function day(offset = 0) {
  const date = new Date(Date.now() - offset * 86400000);
  return new Intl.DateTimeFormat("sv-SE", {
    timeZone: "America/Sao_Paulo",
  }).format(date);
}
