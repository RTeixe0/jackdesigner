import "server-only";
import { createClient, type User } from "@supabase/supabase-js";
import { local } from "./painel-dados";

export const mode = process.env.JACK_AUTH_MODE ?? "atual";
export const legacy = mode === "atual" || mode === "transicao";
export const useEmail = mode === "supabase" || mode === "transicao";
const normalize = (value: string) => value.trim().toLowerCase();
const accounts = (["owner", "admin"] as const).map((role) => ({
  role,
  id: normalize(process.env["JACK_" + role.toUpperCase() + "_ID"] ?? ""),
  email: normalize(process.env["JACK_" + role.toUpperCase() + "_EMAIL"] ?? ""),
}));
export type Account = (typeof accounts)[number];
const url = process.env.SUPABASE_URL ?? "";
const publishable = process.env.SUPABASE_PUBLISHABLE_KEY ?? "";
const secret = process.env.SUPABASE_SECRET_KEY ?? "";
// A prévia SQLite só pode falar com o simulador na própria máquina.
const validHost = local
  ? /^http:\/\/127\.0\.0\.1:\d{4,5}$/.test(url)
  : /^https:\/\/[a-z0-9]+\.supabase\.co\/?$/.test(url);
export const emailReady =
  useEmail &&
  validHost &&
  publishable.startsWith("sb_publishable_") &&
  secret.startsWith("sb_secret_") &&
  accounts.every(
    (a) =>
      /^[0-9a-f]{8}-(?:[0-9a-f]{4}-){3}[0-9a-f]{12}$/.test(a.id) &&
      /^[^@\s]+@[^@\s]+\.[^@\s]+$/.test(a.email),
  ) &&
  accounts[0].id !== accounts[1].id &&
  accounts[0].email !== accounts[1].email;

// Nunca compartilhe uma instância que possa receber uma sessão entre requisições.
function auth(key = publishable) {
  if (!emailReady) throw Error("Login indisponível");
  return createClient(url, key, {
    auth: {
      persistSession: false,
      detectSessionInUrl: false,
      autoRefreshToken: false,
      flowType: "implicit",
    },
    global: {
      fetch: (input, init) =>
        fetch(input, {
          ...init,
          cache: "no-store",
          redirect: "error",
          signal: AbortSignal.timeout(10000),
        }),
    },
  }).auth;
}
export function byEmail(email: unknown) {
  return emailReady && typeof email === "string"
    ? accounts.find((a) => a.email === normalize(email))
    : undefined;
}
export function byTag(tag: string) {
  return emailReady ? accounts.find((a) => a.role[0] === tag) : undefined;
}
function matches(account: Account, user: User | null) {
  return (
    !!user &&
    user.id === account.id &&
    !!user.email_confirmed_at &&
    !user.is_anonymous &&
    normalize(user.email ?? "") === account.email &&
    (!user.banned_until || Date.parse(user.banned_until) <= Date.now())
  );
}
export async function stillAllowed(account: Account) {
  const { data, error } = await auth(secret).admin.getUserById(account.id);
  return !error && matches(account, data.user);
}
export async function requestReset(account: Account) {
  if (await stillAllowed(account))
    await auth().resetPasswordForEmail(account.email);
}
export async function authenticate(
  account: Account,
  password: string,
  code?: string,
) {
  const client = auth();
  const result =
    code === undefined
      ? await client.signInWithPassword({ email: account.email, password })
      : await client.verifyOtp({
          email: account.email,
          type: "recovery",
          token: code,
        });
  if (result.error || !result.data.session) return false;
  try {
    const verified = await client.getUser(result.data.session.access_token);
    if (
      verified.error ||
      !matches(account, verified.data.user) ||
      !matches(account, result.data.user)
    )
      return false;
    if (code !== undefined) {
      const updated = await client.updateUser({ password });
      if (updated.error || !matches(account, updated.data.user)) return false;
    }
    return true;
  } finally {
    // Apenas a sessão opaca da aplicação é enviada ao navegador.
    await client
      .signOut({ scope: code === undefined ? "local" : "global" })
      .catch(() => {});
  }
}
