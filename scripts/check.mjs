import { spawnSync } from "node:child_process";
import { existsSync } from "node:fs";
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
  const api = process.env.API_URL || "http://127.0.0.1:8000";
  const web = process.env.WEB_URL || "http://127.0.0.1:5173";
  for (const base of new Set([
    api,
    process.env.API_SECOND_URL || api,
    web + "/api",
  ])) {
    const target = new URL(base + "/session.php");
    if (!["127.0.0.1", "localhost"].includes(target.hostname))
      throw Error("Full tests require a local test stack");
    const r = await fetch(target, {
      redirect: "error",
      signal: AbortSignal.timeout(5000),
    });
    if (!r.ok || r.headers.get("X-Winter-Test") !== "isolated")
      throw Error(
        "Refused before writing data. Check winter_test, SMTP, API_TARGET and " +
          target.origin,
      );
  }
  run(process.execPath, ["--test", "tests/workflow/gates.test.mjs"]);
  run(process.execPath, ["tests/api/t2.mjs"]);
  js("@playwright/test/cli.js", "test");
  if (existsSync("final-api/shop/checkout.php")) {
    for (const f of ["accounts", "t5", "risk"])
      run(process.execPath, ["tests/api/" + f + ".mjs"]);
  }
}
