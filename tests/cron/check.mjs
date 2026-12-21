// Standalone test: one internal Docker network, one fresh tmpfs database, no host scheduler.
import assert from "node:assert/strict";
import { randomUUID } from "node:crypto";
import { execFileSync } from "node:child_process";
import { readFileSync } from "node:fs";
import { setTimeout as sleep } from "node:timers/promises";
import { fileURLToPath } from "node:url";

const root = fileURLToPath(new URL("../../", import.meta.url));
const context = execFileSync("docker", ["context", "show"], {
  encoding: "utf8",
}).trim();
const endpoint = execFileSync(
  "docker",
  ["context", "inspect", context, "--format", "{{.Endpoints.docker.Host}}"],
  { encoding: "utf8" },
).trim();
const local = (s) =>
  s.startsWith("unix:///") || s.startsWith("npipe:////./pipe/");
assert.ok(
  local(endpoint) &&
    (!process.env.DOCKER_HOST || local(process.env.DOCKER_HOST)),
  "Local Docker only",
);
const project = "winter-t5-qa-cron-" + randomUUID();
const env = {
  ...process.env,
  COMPOSE_DISABLE_ENV_FILE: "1",
  CRON_QA_PASSWORD: randomUUID(),
  CRON_QA_ROOT: randomUUID(),
};
function compose(args, input, timeout = 30000) {
  return execFileSync(
    "docker",
    [
      "--context",
      context,
      "compose",
      "-p",
      project,
      "-f",
      "tests/cron/compose.yaml",
      ...args,
    ],
    {
      cwd: root,
      env,
      input,
      encoding: "utf8",
      timeout,
    },
  ).trim();
}
const exec = (service, ...args) => compose(["exec", "-T", service, ...args]);
const sql = (query) =>
  compose(
    [
      "exec",
      "-T",
      "db",
      "sh",
      "-c",
      'MYSQL_PWD="$MYSQL_ROOT_PASSWORD" exec mysql -uroot -NB winter_test',
    ],
    query,
  );
const worker = (...args) => exec("worker", ...args);
const www = (...args) =>
  compose(["exec", "-T", "-u", "www-data", "worker", ...args]);
const read = (path) => readFileSync(new URL(path, import.meta.url), "utf8");
const batchLog = "batch/log/delete_inactive_users.log";
const tickLog = "batch/log/cron-qa.log";

function guard() {
  assert.equal(exec("db", "printenv", "MYSQL_DATABASE"), "winter_test");
  assert.equal(worker("printenv", "DB_HOST"), "db");
  assert.equal(worker("printenv", "DB_NAME"), "winter_test");
  assert.equal(worker("printenv", "DB_USER"), "winter");
  assert.equal(www("id", "-un"), "www-data");
  const target = sql("SELECT CONCAT(DATABASE(), CHAR(58), @@server_uuid)");
  assert.match(target, /^winter_test:[0-9a-f-]{36}$/);
  assert.equal(
    www(
      "php",
      "-r",
      'require "app/common/db.php"; echo db()->query("SELECT CONCAT(DATABASE(), CHAR(58), @@server_uuid)")->fetchColumn();',
    ),
    target,
  );
  assert.equal(
    sql(`SELECT (SELECT COUNT(*) FROM users),(SELECT COUNT(*) FROM products),
    (SELECT COUNT(*) FROM orders),(SELECT COUNT(*) FROM carts),
    (SELECT COUNT(*) FROM users WHERE status=0 AND created<NOW()-INTERVAL 1 DAY)`),
    "4\t17\t32\t0\t0",
  );
  www(
    "sh",
    "-ec",
    "test -w batch/log && test -w web/avatar && test ! -e batch/log/cron-qa.log && test ! -e batch/log/delete_inactive_users.log",
  );
  console.log(
    "PASS isolated DB, worker and MySQL server match, clean seed, log and avatar directories writable",
  );
}

function boundaries() {
  const tables = ["data_locks", "data_lock_waits"];
  try {
    for (const table of tables)
      sql(`GRANT SELECT ON performance_schema.${table} TO 'winter'@'%'`);
    console.log(
      compose(
        ["exec", "-T", "-u", "www-data", "worker", "php"],
        read("../api/batch-qa.php"),
      ),
    );
  } finally {
    for (const table of tables)
      sql(`REVOKE SELECT ON performance_schema.${table} FROM 'winter'@'%'`);
  }
}

const cases = [
  ["expired", 0, 25],
  ["young", 0, 23],
  ["active", 1, 25],
  ["locked", 2, 25],
].map(([name, status, hours]) => ({
  name,
  status,
  hours,
  photo: randomUUID().replaceAll("-", "") + ".jpg",
}));
function fixtures() {
  for (const { name, status, hours, photo } of cases) {
    www("cp", "web/collection/12.jpg", "web/avatar/" + photo);
    sql(`INSERT INTO users(email,name,password,avatar,status,created)
      VALUES ('cron-${name}@example.test','${name}','disabled','${photo}',${status},NOW()-INTERVAL ${hours} HOUR)`);
  }
}
function snapshot() {
  return {
    users: sql(
      'SELECT id,name,status,IFNULL(avatar,"-"),created FROM users ORDER BY id',
    ).split("\n"),
    photos: www(
      "find",
      "web/avatar",
      "-type",
      "f",
      "-name",
      "*.jpg",
      "-printf",
      "%f\\n",
    )
      .split("\n")
      .filter(Boolean)
      .sort(),
    counts: sql(
      "SELECT (SELECT COUNT(*) FROM orders),(SELECT COUNT(*) FROM products),(SELECT COUNT(*) FROM carts)",
    ),
    batch: www("cat", batchLog).split("\n"),
    ticks: www(
      "sh",
      "-ec",
      "if test -f " + tickLog + "; then cat " + tickLog + "; fi",
    )
      .split("\n")
      .filter(Boolean),
  };
}

function startCron() {
  // Only synthetic credentials generated for this disposable project go into its private crontab.
  compose(
    ["exec", "-T", "worker", "crontab", "-u", "www-data", "-"],
    `DB_HOST=db
DB_NAME=winter_test
DB_USER=winter
DB_PASSWORD=${env.CRON_QA_PASSWORD}
* * * * * exec /bin/sh /qa/tick.sh
`,
  );
  compose([
    "exec",
    "-d",
    "worker",
    "timeout",
    "-k",
    "3",
    "240",
    "/usr/sbin/cron",
    "-f",
  ]);
}

async function observe(n, expected) {
  const deadline = Date.now() + 80000;
  while (Date.now() < deadline) {
    const count = www(
      "sh",
      "-ec",
      `if test -f ${tickLog}; then wc -l <${tickLog}; else echo 0; fi`,
    );
    if (Number(count) >= n) break;
    await sleep(2500);
  }
  const actual = snapshot();
  assert.equal(actual.ticks.length, n, "missing or duplicate cron invocation");
  assert.match(actual.ticks.at(-1), /^\d+ www-data 0$/);
  assert.equal(actual.batch.length, expected.batch.length + 1);
  const line = actual.batch.at(-1);
  assert.match(
    line,
    /^\d{4}-\d{2}-\d{2} \d{2}:\d{2}:\d{2}  deleted [01] users$/,
  );
  assert.ok(line.endsWith(n === 1 ? "deleted 1 users" : "deleted 0 users"));
  assert.deepEqual(actual, {
    ...expected,
    batch: [...expected.batch, line],
    ticks: [...expected.ticks, actual.ticks.at(-1)],
  });
  console.log(
    "PASS cron",
    n,
    actual.ticks.at(-1),
    line,
    "users=" + actual.users.length,
    "photos=" + actual.photos.length,
  );
  return actual;
}

async function run() {
  const entries = read("../../scripts/winter.cron")
    .split(/\r?\n/)
    .filter((l) => l.trim() && !l.startsWith("#"));
  assert.deepEqual(entries, [
    "0 * * * * cd /opt/team_1_no_6 && /usr/bin/docker compose exec -T -u www-data api php batch/delete_inactive_users.php",
  ]);
  compose(
    ["up", "--build", "--wait", "--wait-timeout", "130", "-d", "db", "worker"],
    undefined,
    300000,
  );
  guard();
  boundaries();
  const initial = snapshot();
  assert.equal(initial.users.length, 4);
  assert.deepEqual(initial.photos, []);
  fixtures();
  const before = snapshot();
  assert.deepEqual(before.users.slice(0, 4), initial.users);
  assert.equal(before.counts, "32\t17\t0");
  assert.deepEqual(before.batch, initial.batch);
  assert.equal(before.users.length, 8);
  assert.deepEqual(before.photos, cases.map((x) => x.photo).sort());
  assert.deepEqual(before.ticks, []);
  const expired = cases[0].photo;
  const expected = {
    ...before,
    users: before.users.filter((row) => !row.includes(expired)),
    photos: before.photos.filter((photo) => photo !== expired),
  };
  assert.equal(expected.users.length, 7);
  console.log(
    "Ready: 8 users, 4 avatars. Waiting for two automatic minute boundaries.",
  );
  startCron();
  const one = await observe(1, expected);
  const two = await observe(2, one);
  const [first, last] = two.ticks.map((t) => Number(t.split(" ")[0]));
  assert.ok(
    Math.abs(last - first - 60) <= 5,
    "Expected two consecutive minutes",
  );
  const pid = worker("cat", "/run/crond.pid");
  assert.match(pid, /^[1-9][0-9]*$/);
  assert.equal(worker("cat", "/proc/" + pid + "/comm"), "cron");
  worker("kill", "-TERM", pid);
  worker(
    "sh",
    "-ec",
    'for i in 1 2 3 4 5; do test ! -d "/proc/$1" && exit 0; sleep 1; done; exit 1',
    "sh",
    pid,
  );
  console.log("Cron stopped. Observing one further minute.");
  await sleep(65000);
  worker("test", "!", "-d", "/proc/" + pid);
  assert.deepEqual(snapshot(), two);
  console.log(
    "PASS no third tick, no database, log or photo changes after stopping cron",
  );
}

console.log("Disposable Compose project:", project);
try {
  await run();
} finally {
  compose(["down", "--timeout", "5"], undefined, 60000);
}
