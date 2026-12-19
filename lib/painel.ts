import "server-only";
import { local, storageReady, active, hit, saveSession } from "./painel-dados";
export { local } from "./painel-dados";
import { createHash, randomBytes, timingSafeEqual } from "node:crypto";
import type { NextRequest } from "next/server";
import { site } from "@/data/catalogo";

export const origin = local ? "http://127.0.0.1:3158" : site;
export const cookie = local ? "jack-local" : "__Host-jack";
const digest = process.env.JACK_OWNER_HASH ?? "";
export const configured = storageReady && /^[a-f0-9]{64}$/.test(digest);
function hash(value: string) {
  return createHash("sha256").update(value).digest("hex");
}
export function valid(key: string) {
  return (
    /^[A-Za-z0-9_-]{32}$/.test(key) &&
    timingSafeEqual(Buffer.from(hash(key)), Buffer.from(digest))
  );
}
export function tokenId(token: string) {
  return hash(digest + ":" + token);
}
export async function session(req: NextRequest) {
  const t = req.cookies.get(cookie)?.value;
  if (!t || !/^[a-f0-9]{64}$/.test(t)) return null;
  const id = tokenId(t);
  return (await active(id)) ? id : null;
}
export const lifetime = 60 * 60 * 24 * 7;
export async function issue() {
  const token = randomBytes(32).toString("hex");
  await saveSession(tokenId(token), Date.now() + lifetime * 1000);
  return token;
}
export async function limited(
  req: NextRequest,
  kind: string,
  max: number,
  seconds: number,
) {
  const now = Date.now(),
    window = seconds * 1000;
  const ip = local
    ? "local"
    : (req.headers.get("x-vercel-forwarded-for")?.split(",")[0] ?? "unknown");
  const bucket = hash(digest + kind + ip + Math.floor(now / window));
  return (await hit(bucket, now + window)) > max;
}
export function day(offset = 0) {
  const date = new Date(Date.now() - offset * 86400000);
  return new Intl.DateTimeFormat("sv-SE", {
    timeZone: "America/Sao_Paulo",
  }).format(date);
}
