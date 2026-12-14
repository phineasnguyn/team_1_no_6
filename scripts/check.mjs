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
run(process.execPath, ["scripts/verify-checkpoint.mjs", "T2"]);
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
  // Verify the running Compose project, not just a flag supplied by the caller.
  const compose = (...args) =>
    execFileSync("docker", ["compose", ...args], { encoding: "utf8" }).trim();
  if (
    compose("exec", "-T", "api", "printenv", "DB_NAME") !== "winter_test" ||
    compose("exec", "-T", "db", "printenv", "MYSQL_DATABASE") !==
      "winter_test" ||
    compose("exec", "-T", "api", "printenv", "DB_HOST") !== "db" ||
    compose("exec", "-T", "frontend", "printenv", "API_TARGET") !== "http://api"
  )
    throw Error("Full tests require a dedicated winter_test stack");
  const api = process.env.API_URL || "http://127.0.0.1:8000";
  const web = process.env.WEB_URL || "http://127.0.0.1:5173";
  for (const [url, service, port] of [
    [api, "api", "80"],
    [web, "frontend", "5173"],
  ]) {
    const address = compose("port", service, port);
    if (!address.startsWith("127.0.0.1:") || url !== "http://" + address)
      throw Error("Check API_URL and WEB_URL against the selected QA project");
    const path = service === "api" ? "/session.php" : "/api/session.php";
    const response = await fetch(url + path, {
      redirect: "error",
      signal: AbortSignal.timeout(10000),
    });
    if (!response.ok || !(await response.json()).data?.csrf)
      throw Error("QA API or Vue proxy is not ready");
  }
  run(process.execPath, ["--test", "tests/workflow/gates.test.mjs"]);
  run(process.execPath, ["tests/api/t2.mjs"]);
  js("@playwright/test/cli.js", "test");
}
