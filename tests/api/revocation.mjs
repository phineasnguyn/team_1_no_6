// Run alone on isolated QA. Requires PHP CLI and read access to performance_schema lock tables.
import { execFileSync, spawn } from "node:child_process";
import { once } from "node:events";
import assert from "node:assert/strict";
import { client } from "./client.mjs";
assert.equal(process.env.TEST_DB, "isolated");
assert.equal(process.env.DB_NAME, "winter_test");
const docker = process.env.QA_DOCKER === "1";
const base = new URL(process.env.API_URL);
assert.ok(["localhost", "127.0.0.1"].includes(base.hostname));
assert.equal(base.origin, process.env.API_URL);
if (docker) {
  const port = execFileSync("docker", ["compose", "port", "api", "80"], {
    encoding: "utf8",
  }).trim();
  assert.equal(port, "127.0.0.1:" + base.port);
  assert.equal(base.protocol, "http:");
} else {
  assert.equal(base.protocol, "http:");
  assert.equal(process.env.DB_HOST, "127.0.0.1");
  assert.match(process.env.WINTER_QA_ID, /^[a-f0-9]{32}$/);
  assert.match(process.env.DB_PORT, /^[1-9][0-9]{3,4}$/);
  assert.ok(
    process.env.DB_USER &&
      process.env.DB_USER !== "root" &&
      process.env.DB_PASSWORD,
  );
}
const session = await fetch(new URL("/session.php", base), {
  redirect: "error",
  signal: AbortSignal.timeout(5000),
});
assert.equal(session.headers.get("X-Winter-Test"), "isolated");
if (!docker) {
  assert.equal(session.headers.get("X-Winter-Stack"), process.env.WINTER_QA_ID);
  assert.equal(session.headers.get("X-Winter-DB-Port"), process.env.DB_PORT);
}
const user = await client(),
  admin = await client();
await admin("login.php", { login: "admin001", password: "Admin123!" });
await user("login.php", { login: "user1@example.test", password: "User123!" });
const { id } = (await user("shop/orders.php?status=1")).items[0];
const read = () => admin("admin/order.php?id=" + id);
const before = await read();
const child = spawn(
  docker ? "docker" : "php",
  [
    ...(docker ? ["compose", "exec", "-T", "api", "php"] : []),
    "-r",
    `
if (getenv("DB_NAME")!=="winter_test") exit(2);
require '${docker ? "app" : "final-api/app"}/common/db.php';
$db=db();
if ($db->query("SELECT DATABASE()")->fetchColumn() !== 'winter_test') exit(2);
// Fail before taking a lock or asking the browser to send a cancellation.
$waitSql="SELECT COUNT(*) FROM performance_schema.data_lock_waits w JOIN performance_schema.data_locks l ON w.BLOCKING_ENGINE_LOCK_ID=l.ENGINE_LOCK_ID WHERE l.OBJECT_SCHEMA='winter_test' AND l.OBJECT_NAME='users' AND l.THREAD_ID=PS_CURRENT_THREAD_ID()";
$db->query($waitSql)->fetchColumn();
$db->beginTransaction();
$db->exec("UPDATE users SET session_version=session_version+1 WHERE id=1");
echo "locked";
for($i=0;$i<200;$i++){
 $wait=$db->query($waitSql)->fetchColumn();
 if($wait){$db->commit();exit(0);}
 usleep(20000);
}
// Revoke the QA session even on timeout so a delayed POST cannot cancel the order.
$db->commit();
exit(1);
`,
  ],
  { stdio: ["ignore", "pipe", "inherit"] },
);
const ended = once(child, "exit");
const [ready] = await Promise.race([
  once(child.stdout, "data"),
  ended.then(() => [Buffer.from("exited before lock")]),
]);
assert.equal(ready.toString(), "locked");
await user("shop/order_cancel.php", { id, cancel_reason: "Đặt nhầm" }, 403);
assert.equal((await ended)[0], 0, "No waiting row lock observed");
assert.deepEqual(await read(), before);
console.log(
  "PASS waiting user cancellation rejected after session revocation, order and inventory identical",
);
