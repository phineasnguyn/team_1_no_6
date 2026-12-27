import { test } from "node:test";
import assert from "node:assert/strict";
import { spawnSync } from "node:child_process";
import { randomBytes } from "node:crypto";
import { readFileSync } from "node:fs";
import { verifyDemo } from "../scripts/verify-vps-demo.mjs";

const port = "18540";
const origin = "http://127.0.0.1:" + port;
const app = randomBytes(24).toString("hex");
const root = randomBytes(24).toString("hex");
function render(extra = {}) {
  return spawnSync(
    "docker",
    [
      "compose",
      "--env-file",
      "deploy/demo/example.env",
      "-f",
      "compose.demo.yaml",
      "config",
      "--format",
      "json",
    ],
    {
      encoding: "utf8",
      env: {
        ...process.env,
        COMPOSE_PROJECT_NAME: "winter54-demo-check",
        DEMO_PORT: port,
        DEMO_ORIGIN: origin,
        DEMO_DB_PASSWORD: app,
        DEMO_ROOT_PASSWORD: root,
        ...extra,
      },
    },
  );
}

test("Render the dedicated Compose without a daemon or real credentials", () => {
  const r = render();
  assert.equal(r.status, 0);
  const c = JSON.parse(r.stdout);
  verifyDemo(c);
  const valid = spawnSync(process.execPath, ["scripts/verify-vps-demo.mjs"], {
    input: r.stdout,
    encoding: "utf8",
  });
  assert.equal(valid.status, 0);
  assert.ok(!(valid.stdout + valid.stderr).includes(app));
  assert.equal(c.services.web.environment.DEMO_ORIGIN, origin);
  assert.ok(c.services.web.build.dockerfile.endsWith("web.Dockerfile"));
  assert.equal(c.services.api.environment.DB_NAME, "winter_demo");
  assert.equal(c.services.db.environment.MYSQL_DATABASE, "winter_demo");
  assert.ok(!JSON.stringify(c.services.web).includes(app));
  assert.ok(!JSON.stringify(c.services.api).includes(root));
  assert.ok(!JSON.stringify(c.services.mail).includes(app));
  for (const name of [
    "DEMO_DB_PASSWORD",
    "DEMO_ROOT_PASSWORD",
    "DEMO_ORIGIN",
  ]) {
    assert.notEqual(render({ [name]: "" }).status, 0, name);
  }
  verifyDemo(
    JSON.parse(render({ DEMO_ORIGIN: "https://shop.example.test" }).stdout),
  );
});

test("Reject unsafe overrides independently, without echoing values", () => {
  const r = render();
  assert.equal(r.status, 0);
  const mutations = [
    (c) => (c.services.web.build.args = { PRIVATE: app }),
    (c) => (c.services.api.build = { context: "." }),
    (c) =>
      (c.services.db.volumes[1].source = "/unrelated/database/01-schema.sql"),
    (c) => c.services.db.command.push("--skip-networking"),
    (c) => (c.name = "existing"),
    (c) => (c.services.web.environment.DEMO_ORIGIN = "https://wrong.test"),
    (c) =>
      (c.services.web.environment.DEMO_ORIGIN =
        c.services.api.environment.APP_URL =
          'https://x.test";#'),
    (c) =>
      (c.services.web.environment.DEMO_ORIGIN =
        c.services.api.environment.APP_URL =
          "https://a.test/path"),
    (c) => c.services.db.volumes.pop(),
    (c) => (c.services.db.volumes[1].source = "/tmp/evil.sql"),
    (c) => (c.services.api.command = []),
    (c) => (c.services.api.volumes[0].source = "other"),
    (c) => (c.services.db.cpus = 2),
    (c) => (c.services.db.image = "foreign:8.4"),
    (c) => (c.services.web.environment.SECRET = app),
    (c) => (c.services.web.ports[0].protocol = "udp"),
    (c) => (c.services.web.security_opt = []),
    (c) => (c.services.mail.environment.MP_SMTP_RELAY_CONFIG = "/tmp/config"),
    (c) => (c.volumes.dbdata.driver_opts = { device: "/host", o: "bind" }),
    (c) => (c.services.web.ports[0].host_ip = "0.0.0.0"),
    (c) => (c.services.db.ports = [{ target: 3306, published: "3306" }]),
    (c) => (c.services.mail.network_mode = "host"),
    (c) => (c.services.api.privileged = true),
    (c) =>
      (c.services.web.volumes = [
        { type: "bind", source: "/", target: "/app" },
      ]),
    (c) => (c.networks.data.internal = false),
    (c) => (c.networks.backend.external = true),
    (c) => (c.services.web.networks.data = null),
    (c) => (c.volumes.dbdata.name = "preexisting"),
    (c) =>
      (c.services.db.volumes.find((v) => v.type === "bind").read_only = false),
    (c) => (c.services.api.environment.APP_URL = "http://wrong.example"),
    (c) => (c.services.api.environment.APP_URL = "https://example.test/path"),
    (c) => (c.services.api.environment.APP_URL = "http://127.0.0.1:9999"),
    (c) => (c.services.api.environment.SMTP_HOST = "smtp.example.test"),
    (c) => (c.services.api.environment.TEST_DB = "isolated"),
    (c) => (c.services.api.environment.DB_PASSWORD = root),
    (c) => (c.services.db.environment.MYSQL_ROOT_PASSWORD = app),
    (c) => (c.services.db.mem_limit = "2147483648"),
    (c) => (c.services.web.image = "example:latest"),
  ];
  for (const mutate of mutations) {
    const c = JSON.parse(r.stdout);
    mutate(c);
    assert.throws(
      () => verifyDemo(c),
      (err) => !err.message.includes(root) && !err.message.includes(app),
      String(mutate),
    );
  }
  for (const input of [app, "{}", "null", '{"name":"' + app + '"}']) {
    const result = spawnSync(
      process.execPath,
      ["scripts/verify-vps-demo.mjs"],
      { input, encoding: "utf8" },
    );
    assert.equal(result.status, 1);
    assert.ok(!(result.stderr + result.stdout).includes(app));
  }
});

test("Web build uses a positive list and serves dist only", () => {
  const dockerfile = readFileSync("deploy/demo/web.Dockerfile", "utf8");
  assert.match(dockerfile, /npm ci/);
  assert.match(dockerfile, /npm run build/);
  assert.doesNotMatch(dockerfile, /npm run (dev|preview)|COPY \. /);
  const allow = readFileSync("deploy/demo/web.Dockerfile.dockerignore", "utf8")
    .trim()
    .split(/\r?\n/);
  assert.equal(allow[0], "**");
  assert.ok(
    allow.every(
      (line) =>
        !line.startsWith("!") ||
        /^!(final-frontend\/(package(-lock)?\.json|index\.html|vite\.config\.js|src\/\*\*|public\/favicon\.ico)|deploy\/demo\/default\.conf\.template)$/.test(
          line,
        ),
    ),
  );
});

test("HTTP smoke refuses non-loopback targets before sending any request", () => {
  for (const url of [
    "https://shop.example.test",
    "http://localhost:18540",
    "http://127.0.0.1:80",
    "http://127.0.0.1:18540/path",
    "http://127.0.0.1:65536",
    "http://127.0.0.1:18540@other.test",
  ]) {
    const r = spawnSync(process.execPath, ["tests/vps-smoke.mjs", url], {
      encoding: "utf8",
    });
    assert.equal(r.status, 1);
    assert.match(r.stderr, /cli-args/);
  }
});
