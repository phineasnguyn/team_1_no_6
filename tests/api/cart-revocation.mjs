// Single-use Windows QA stack. Requires temporary SELECT on the two lock tables.
import { spawn, execFileSync } from "node:child_process";
import { once } from "node:events";
import assert from "node:assert/strict";
import { client } from "./client.mjs";
const { TEST_DB, DB_NAME, DB_HOST, API_URL, WINTER_QA_ID } = process.env;
assert.equal(TEST_DB, "isolated");
assert.equal(DB_HOST, "127.0.0.1");
assert.equal(DB_NAME, "winter_test");
assert.match(API_URL, /^http:\/\/127\.0\.0\.1:\d+$/);
assert.match(WINTER_QA_ID, /^[0-9a-f]{32}$/);
const session = await fetch(API_URL + "/session.php", {
  redirect: "error",
  signal: AbortSignal.timeout(5000),
});
assert.equal(session.headers.get("X-Winter-Stack"), WINTER_QA_ID);
assert.equal(session.headers.get("X-Winter-Test"), "isolated");
const { DB_PORT, DB_USER, DB_PASSWORD } = process.env;
assert.match(DB_PORT, /^[1-9][0-9]{3,4}$/);
assert.ok(DB_USER && DB_USER !== "root" && DB_PASSWORD);
assert.equal(session.headers.get("X-Winter-DB-Port"), DB_PORT);
const preflight = `
if (getenv("DB_NAME")!=="winter_test") exit(2);
require 'final-api/app/common/db.php';
$db=db();
if ($db->query("SELECT DATABASE()")->fetchColumn() !== 'winter_test') exit(2);
// Fail before taking a lock or asking the browser to send a mutation.
$waitSql="SELECT COUNT(*) FROM performance_schema.data_lock_waits w JOIN performance_schema.data_locks l ON w.BLOCKING_ENGINE_LOCK_ID=l.ENGINE_LOCK_ID WHERE l.OBJECT_SCHEMA='winter_test' AND l.OBJECT_NAME='users' AND l.THREAD_ID=PS_CURRENT_THREAD_ID()";
$db->query($waitSql)->fetchColumn();
if ((string)$db->query("SELECT @@port")->fetchColumn() !== getenv("DB_PORT")) exit(2);
`;
execFileSync("php", ["-r", preflight]);
const login = async () => {
  const user = await client();
  await user("login.php", {
    login: "user1@example.test",
    password: "User123!",
  });
  return user;
};
const route = "shop/cart.php";
const item = { product_id: 15, quantity: 1 };
const first = await login();
assert.equal((await first(route)).count, 0);
const failures = [];
try {
  await first(route, { ...item, action: "add" });
  for (const action of ["add", "set", "delete"]) {
    const user = await login();
    const before = await user(route);
    const child = spawn(
      "php",
      [
        "-r",
        `
${preflight}
$db->beginTransaction();
$db->exec("UPDATE users SET session_version=session_version+1 WHERE id=1");
echo "locked";
for($i=0;$i<200;$i++){
 $wait=$db->query($waitSql)->fetchColumn();
 if($wait){$db->commit();exit(0);}
 usleep(20000);
}
// Revoke the QA session even on timeout so a delayed POST cannot mutate the cart.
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

    const response = await user(
      route,
      { action, product_id: 15, quantity: 2 },
      403,
    ).then(
      () => true,
      () => false,
    );
    const waited = (await ended)[0] === 0;
    const fresh = await login();
    const after = await fresh(route);
    console.log(action, {
      waited,
      rejected403: response,
      before: before.count,
      after: after.count,
    });
    if (
      !waited ||
      !response ||
      JSON.stringify(before) !== JSON.stringify(after)
    )
      failures.push(action);
  }
} finally {
  const cleanup = await login();
  await cleanup(route, { action: "delete", product_id: 15 });
}
assert.deepEqual(failures, []);
console.log(
  "PASS all three writes denied after session revocation, cart unchanged",
);
