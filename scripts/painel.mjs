import { randomBytes, createHash } from "node:crypto";
import { readFileSync, writeFileSync, mkdirSync, existsSync } from "node:fs";
import { homedir } from "node:os";
import { resolve } from "node:path";
import { spawn } from "node:child_process";
const mode = process.argv[2];
const gen = () => randomBytes(24).toString("base64url");
const hash = (s) => createHash("sha256").update(s).digest("hex");
// Produção fica fora do repositório e de qualquer diretório servido pela aplicação.
if (mode === "gerar" || mode === "senha") {
  if (process.env.VERCEL) throw Error("Use o computador do proprietário.");
  const base = resolve(homedir(), ".local", "state");
  const vault = resolve(base, "jackdesigner-producao");
  const password = resolve(vault, "senha");
  if (mode === "gerar") {
    mkdirSync(base, { recursive: true, mode: 0o700 });
    // mkdir exclusivo impede uma segunda execução de trocar a senha em uso.
    mkdirSync(vault, { mode: 0o700 });
    const key = gen();
    const options = { flag: "wx", mode: 0o600 };
    writeFileSync(password, key, options);
    writeFileSync(resolve(vault, "JACK_OWNER_HASH"), hash(key), options);
  } else {
    if (!process.stdout.isTTY) throw Error("Use um terminal privado.");
    process.stdout.write(readFileSync(password, "utf8") + "\n");
  }
  process.exit();
}
if (process.env.VERCEL || !["local", "acesso"].includes(mode))
  throw Error("Apenas no computador local.");
const dir = resolve(".painel-local"),
  file = resolve(dir, "senha");
mkdirSync(dir, { recursive: true, mode: 0o700 });
if (!existsSync(file)) writeFileSync(file, gen(), { flag: "wx", mode: 0o600 });
const key = readFileSync(file, "utf8").trim();
if (mode === "acesso") {
  if (!process.stdout.isTTY) throw Error("Use um terminal privado.");
  console.log("Senha exclusiva da prévia local:", key);
} else {
  const server = spawn(
    process.execPath,
    [
      "node_modules/next/dist/bin/next",
      "start",
      "-H",
      "127.0.0.1",
      "-p",
      "3158",
    ],
    {
      stdio: "inherit",
      env: {
        ...process.env,
        JACK_AUTH_MODE: "atual",
        JACK_LOCAL: "1",
        JACK_OWNER_HASH: hash(key),
        JACK_LOCAL_DB: "file:" + resolve(dir, "dados.db"),
      },
    },
  );
  server.on("exit", (code) => process.exit(code ?? 1));
}
