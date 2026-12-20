// Uso administrativo, somente em processo privado fora das rotas HTTP.
// Nunca imprime UUID, chave, endereço ou senha. Não reutiliza contas existentes.
import { randomBytes } from "node:crypto";
import { createClient } from "@supabase/supabase-js";
const role = process.argv[2];
const base = process.env.SUPABASE_URL;
const secret = process.env.SUPABASE_SECRET_KEY;
const owner = process.env.JACK_OWNER_EMAIL?.trim().toLowerCase();
const admin = process.env.JACK_ADMIN_EMAIL?.trim().toLowerCase();
if (
  !["owner", "admin"].includes(role) ||
  process.env.JACK_IDENTITY_CONFIRMED !== role ||
  !/^https:\/\/[a-z0-9]+\.supabase\.co\/?$/.test(base ?? "") ||
  !secret?.startsWith("sb_secret_") ||
  ![owner, admin].every((v) => v && /^[^@\s]+@[^@\s]+\.[^@\s]+$/.test(v)) ||
  owner === admin ||
  process.env["JACK_" + role?.toUpperCase() + "_ID"]
) {
  console.error(
    "Provisionamento bloqueado. Confira o projeto, os dois endereços, o papel e a confirmação de titularidade.",
  );
  process.exit(1);
}
try {
  const client = createClient(base, secret, {
    auth: {
      persistSession: false,
      autoRefreshToken: false,
      detectSessionInUrl: false,
    },
    global: {
      fetch: (input, init) =>
        fetch(input, {
          ...init,
          redirect: "error",
          signal: AbortSignal.timeout(10000),
        }),
    },
  });
  // Somente após comprovação externa de titularidade. A senha inicial nunca é entregue.
  const { data, error } = await client.auth.admin.createUser({
    email: role === "owner" ? owner : admin,
    password: randomBytes(36).toString("base64url") + "!Aa7",
    email_confirm: true,
  });
  if (error || !data.user?.id) throw Error();
  console.log(
    "Conta criada. Conferir UUID em Authentication → Users antes de configurar a Vercel.",
  );
} catch {
  console.error(
    "Não foi possível criar a conta. Confira o painel do Supabase. Não adote contas preexistentes sem revisão.",
  );
  process.exitCode = 1;
}
