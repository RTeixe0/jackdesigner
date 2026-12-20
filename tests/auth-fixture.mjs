import { DatabaseSync } from "node:sqlite";
import { createServer } from "node:http";
import { spawn } from "node:child_process";
import { once } from "node:events";
import { mkdtemp, rm } from "node:fs/promises";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { randomBytes, randomUUID, createHash } from "node:crypto";
export const base = "http://127.0.0.1:3158";
export async function fixture() {
  const dir = await mkdtemp(join(tmpdir(), "jd-auth-"));
  const random = () => randomBytes(24).toString("base64url");
  const old = random();
  const accounts = ["owner", "admin", "other"].map((name) => ({
    id: randomUUID(),
    email: name + "@example.invalid",
    password: random(),
    verified: true,
    code: "",
    used: 0,
  }));
  const [owner, admin] = accounts;
  const tokens = new Map();
  const pub = "sb_publishable_" + random(),
    secret = "sb_secret_" + random();
  const user = (a) => ({
    id: a.id,
    email: a.email,
    email_confirmed_at: a.verified ? new Date().toISOString() : null,
    user_metadata: { role: "owner" },
    app_metadata: { provider: "email" },
    aud: "authenticated",
    role: "authenticated",
    banned_until: a.banned,
  });
  const mock = createServer(async (req, res) => {
    let raw = "";
    for await (const chunk of req) raw += chunk;
    const body = raw ? JSON.parse(raw) : {};
    const url = new URL(req.url, "http://127.0.0.1");
    const path = url.pathname.slice("/auth/v1/".length);
    const send = (data, status = 200) => {
      res.writeHead(status, { "Content-Type": "application/json" });
      res.end(JSON.stringify(data));
    };
    const fail = () =>
      send({ message: "invalid", code: "invalid_credentials" }, 400);
    if (path.startsWith("admin/users/") && req.headers.apikey === secret) {
      const account = accounts.find((a) => path.endsWith("/" + a.id));
      return account ? send(user(account)) : fail();
    }
    if (req.headers.apikey !== pub) return fail();
    const account = accounts.find((a) => body.email === a.email);
    const token = req.headers.authorization?.slice(7);
    const current = tokens.get(token);
    if (path === "recover" && account && !url.search) {
      account.code = String(100000 + Math.floor(Math.random() * 900000));
      account.used++;
      return send({});
    }
    if (path === "token" || path === "verify") {
      if (!account) return fail();
      if (path === "token" && body.password !== account.password) return fail();
      if (path === "verify") {
        if (
          body.type !== "recovery" ||
          !account.code ||
          body.token !== account.code
        )
          return fail();
        account.code = "";
      }
      const access = random();
      tokens.set(access, account);
      return send({
        access_token: access,
        refresh_token: random(),
        expires_in: 3600,
        token_type: "bearer",
        user: user(account),
      });
    }
    if (path === "user" && current) {
      if (req.method === "PUT") current.password = body.password;
      return send(user(current));
    }
    if (path === "logout" && current) {
      tokens.delete(token);
      return send({});
    }
    return fail();
  });
  mock.listen(0, "127.0.0.1");
  await once(mock, "listening");
  let child;
  async function stop() {
    if (child && child.exitCode === null && child.signalCode === null) {
      const exit = once(child, "exit");
      child.kill();
      await exit;
    }
  }
  async function start(mode, overrides = {}) {
    await stop();
    const env = {
      ...process.env,
      NEXT_TELEMETRY_DISABLED: "1",
      JACK_LOCAL: "1",
      JACK_LOCAL_DB: "file:" + join(dir, "test.db"),
      JACK_OWNER_HASH: createHash("sha256").update(old).digest("hex"),
      JACK_AUTH_MODE: mode,
      SUPABASE_URL: "http://127.0.0.1:" + mock.address().port,
      SUPABASE_SECRET_KEY: secret,
      SUPABASE_PUBLISHABLE_KEY: pub,
      JACK_OWNER_ID: owner.id,
      JACK_ADMIN_ID: admin.id,
      JACK_OWNER_EMAIL: owner.email,
      JACK_ADMIN_EMAIL: admin.email,
      ...overrides,
    };
    delete env.VERCEL;
    child = spawn(
      process.execPath,
      [
        "node_modules/next/dist/bin/next",
        "start",
        "-H",
        "127.0.0.1",
        "-p",
        "3158",
      ],
      { env, stdio: ["ignore", "pipe", "inherit"] },
    );
    await new Promise((resolve, reject) => {
      const timeout = setTimeout(() => reject(Error("Tempo excedido")), 15000);
      child.once("exit", () => {
        clearTimeout(timeout);
        reject(Error("Porta 3158 indisponível"));
      });
      child.stdout.on("data", (d) => {
        if (d.toString().includes("Ready")) {
          clearTimeout(timeout);
          resolve();
        }
      });
    });
  }
  async function close() {
    await stop();
    mock.close();
    await rm(dir, { recursive: true, force: true });
  }
  function expire() {
    const db = new DatabaseSync(join(dir, "test.db"));
    try {
      db.exec("UPDATE jd_session SET expires=0");
    } finally {
      db.close();
    }
  }
  return { start, close, accounts, old, tokens, expire };
}
