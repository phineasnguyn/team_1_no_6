// Run alone on the isolated local test database. Requires PHP CLI + performance_schema read.
import { spawn } from "node:child_process";
import { once } from "node:events";
import assert from "node:assert/strict";
import { client } from "./client.mjs";
assert.equal(process.env.TEST_DB, "isolated");
assert.equal(process.env.DB_NAME, "winter_test");
assert.equal(process.env.API_URL, "http://127.0.0.1:8100");
const user = await client(),
  admin = await client();
await admin("login.php", { login: "admin001", password: "Admin123!" });
await user("login.php", { login: "user1@example.test", password: "User123!" });
const { id } = (await user("shop/orders.php?status=1")).items[0];
const read = () => admin("admin/order.php?id=" + id);
const before = await read();
const child = spawn(
  "php",
  [
    "-r",
    `
require 'final-api/app/common/db.php';
$db=db();
$db->beginTransaction();
$db->exec("UPDATE users SET session_version=session_version+1 WHERE id=1");
echo "locked";
for($i=0;$i<200;$i++){
 $wait=$db->query("SELECT COUNT(*) FROM performance_schema.data_lock_waits w JOIN performance_schema.data_locks l ON w.BLOCKING_ENGINE_LOCK_ID=l.ENGINE_LOCK_ID WHERE l.OBJECT_SCHEMA='winter_test' AND l.OBJECT_NAME='users'")->fetchColumn();
 if($wait){$db->commit();exit(0);}
 usleep(20000);
}
$db->rollBack();
exit(1);
`,
  ],
  { stdio: ["ignore", "pipe", "inherit"] },
);
const ended = once(child, "exit");
const [ready] = await once(child.stdout, "data");
assert.equal(ready.toString(), "locked");
await user("shop/order_cancel.php", { id, cancel_reason: "Đặt nhầm" }, 403);
assert.equal((await ended)[0], 0, "No waiting row lock observed");
assert.deepEqual(await read(), before);
console.log(
  "PASS waiting user cancellation rejected after session revocation, order and inventory identical",
);
