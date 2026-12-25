import { existsSync } from "node:fs";
import { execFileSync, spawnSync } from "node:child_process";
import { resolve } from "node:path";
if (!["quick", "full"].includes(process.argv[2]))
  throw Error("Specify quick or full");
const full = process.argv[2] === "full";
const native = process.env.LOCAL_PHP === "1";
const frontend = resolve("final-frontend");
function run(bin, args, cwd = process.cwd()) {
  const r = spawnSync(bin, args, { cwd, stdio: "inherit" });
  if (r.status !== 0)
    throw Error([bin, ...args].join(" ") + " failed: " + (r.error || r.status));
}
function php(...args) {
  if (native) run("php", args, resolve("final-api"));
  else run("docker", ["compose", "exec", "-T", "api", "php", ...args]);
}
const js = (file, ...args) =>
  run(process.execPath, ["node_modules/" + file, ...args], frontend);
run(process.execPath, ["scripts/task.mjs", "list"]);
run(process.execPath, ["scripts/verify-checkpoint.mjs", "T5"]);
run(process.execPath, [
  "--test",
  "tests/agents/agy-task.test.mjs",
  "tests/agents/handoff.test.mjs",
  "tests/agents/design-mcp.test.mjs",
]);
php(
  "vendor/bin/phpcs",
  "--standard=PSR12",
  "-n",
  "--ignore=*/vendor/*,*/announcement.php,*/app/common/api.php,*/app/controller/common.php",
  "--extensions=php",
  ".",
);
js("eslint/bin/eslint.js", "src");
js("prettier/bin/prettier.cjs", "--check", "src");
js("vitest/vitest.mjs", "run");
js("vite/bin/vite.js", "build");
if (full) {
  if (process.env.TEST_DB !== "isolated")
    throw Error("Use an isolated test stack, set TEST_DB=isolated");
  if (native) {
    const {
      WINTER_QA_ID: id,
      WEB_URL: web,
      API_URL: api,
      API_SECOND_URL: second,
      MAIL_URL: mail,
    } = process.env;
    if (
      !/^[a-f0-9]{32}$/.test(id) ||
      new Set([web, api, second, mail]).size !== 4
    )
      throw Error(
        "Use two separate local QA workers and dedicated Vue and Mailpit ports",
      );
    for (const url of [api, second, web, mail]) {
      if (!/^http:\/\/127\.0\.0\.1:[0-9]+$/.test(url))
        throw Error("QA requires loopback URLs");
      const path =
        url === mail
          ? "/api/v1/messages"
          : (url === web ? "/api" : "") + "/session.php";
      const res = await fetch(url + path, {
        redirect: "error",
        signal: AbortSignal.timeout(5000),
      });
      if (!res.ok) throw Error("QA service unavailable");
      const body = await res.json();
      if (url === mail) {
        if (body.total !== 0 || !Array.isArray(body.messages))
          throw Error("Use a fresh Mailpit inbox");
      } else if (
        res.headers.get("X-Winter-Test") !== "isolated" ||
        res.headers.get("X-Winter-Stack") !== id ||
        res.headers.get("X-Winter-DB-Port") !== process.env.DB_PORT ||
        !body.data?.csrf
      ) {
        throw Error("Wrong PHP worker or Vue proxy");
      }
    }
  } else {
    // Check the actual running Compose project before allowing writes.
    const compose = (...args) =>
      execFileSync("docker", ["compose", ...args], { encoding: "utf8" }).trim();
    if (
      compose("exec", "-T", "api", "printenv", "DB_NAME") !== "winter_test" ||
      compose("exec", "-T", "db", "printenv", "MYSQL_DATABASE") !==
        "winter_test" ||
      compose("exec", "-T", "api", "printenv", "DB_HOST") !== "db" ||
      compose("exec", "-T", "api", "printenv", "SMTP_HOST") !== "mail" ||
      compose("exec", "-T", "api", "printenv", "SMTP_PORT") !== "1025" ||
      compose("exec", "-T", "api", "printenv", "SMTP_USER") ||
      compose("exec", "-T", "api", "printenv", "SMTP_PASSWORD") ||
      compose("exec", "-T", "frontend", "printenv", "API_TARGET") !==
        "http://api"
    )
      throw Error("Full tests require a dedicated winter_test stack");
    const mail = process.env.MAIL_URL || "http://127.0.0.1:8025";
    const mailPort = compose("port", "mail", "8025");
    if (!mailPort.startsWith("127.0.0.1:") || mail !== "http://" + mailPort)
      throw Error("Check MAIL_URL against the selected QA project");
    const api = process.env.API_URL || "http://127.0.0.1:8000";
    if (process.env.API_SECOND_URL && process.env.API_SECOND_URL !== api)
      throw Error("API_SECOND_URL must match the selected Apache API");
    const web = process.env.WEB_URL || "http://127.0.0.1:5173";
    for (const [url, service, port] of [
      [api, "api", "80"],
      [web, "frontend", "5173"],
    ]) {
      const address = compose("port", service, port);
      if (!address.startsWith("127.0.0.1:") || url !== "http://" + address)
        throw Error(
          "Check API_URL and WEB_URL against the selected QA project",
        );
      const path = service === "api" ? "/session.php" : "/api/session.php";
      const response = await fetch(url + path, {
        redirect: "error",
        signal: AbortSignal.timeout(10000),
      });
      if (
        !response.ok ||
        response.headers.get("X-Winter-Test") !== "isolated" ||
        !(await response.json()).data?.csrf
      )
        throw Error("QA API or Vue proxy is not ready");
    }
  }
  run(process.execPath, ["--test", "tests/workflow/gates.test.mjs"]);
  run(process.execPath, ["tests/api/t2.mjs"]);
  js("@playwright/test/cli.js", "test");
  if (existsSync("final-api/shop/checkout.php")) {
    for (const f of ["accounts", "t5", "risk"])
      run(process.execPath, ["tests/api/" + f + ".mjs"]);
  }
}
