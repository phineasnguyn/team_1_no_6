// Run only in a single-use Compose QA project. No SQL is run against demo tables.
import assert from "node:assert/strict";
import { execFileSync } from "node:child_process";
import { readFileSync } from "node:fs";
import { randomUUID } from "node:crypto";

assert.equal(process.env.TEST_DB, "isolated");
assert.equal(process.env.DB_NAME, "winter_test");
assert.match(
  process.env.COMPOSE_PROJECT_NAME ?? "",
  /^winter-[a-z0-9-]*qa[a-z0-9-]*$/,
);
const compose = (args, input) =>
  execFileSync("docker", ["compose", "exec", "-T", ...args], {
    input,
    encoding: "utf8",
  });
for (const [svc, key, value] of [
  ["db", "MYSQL_DATABASE", "winter_test"],
  ["api", "DB_NAME", "winter_test"],
  ["api", "DB_HOST", "db"],
  ["api", "SMTP_HOST", "mail"],
])
  assert.equal(compose([svc, "printenv", key]).trim(), value);
const mysql = (args, input) =>
  compose(
    [
      "db",
      "sh",
      "-c",
      'MYSQL_PWD="$MYSQL_ROOT_PASSWORD" exec "$@"',
      "sh",
      ...args,
    ],
    input,
  );
const sql = (db, query) =>
  mysql(
    ["mysql", "-uroot", "-NB", "--default-character-set=utf8mb4", db],
    query,
  ).trim();
const id = randomUUID().replaceAll("-", "");
const [source, copy, restore] = ["before", "after", "restored"].map(
  (name) => "winter_test_" + name + "_" + id,
);
for (const name of [source, copy, restore])
  sql("winter_test", "CREATE DATABASE " + name + " CHARACTER SET utf8mb4");
const read = (name) => readFileSync("database/" + name + ".sql", "utf8");
for (const name of ["01-schema", "02-seed", "03-orders"])
  sql(source, read(name));
sql(
  source,
  `INSERT INTO carts(user_id,product_id,quantity) VALUES (1,15,3);
INSERT INTO orders(order_code,user_id,receiver_name,phone,address,total_amount)
VALUES ('QA-T4',1,'QA','0900000000','QA',10000);
INSERT INTO order_details(order_id,product_id,product_name,price,quantity) VALUES (1,3,'QA',10000,1);
INSERT INTO order_histories(order_id,from_status,to_status,actor_type,actor_id) VALUES (1,NULL,1,1,1);`,
);
const dump = (db) =>
  mysql([
    "mysqldump",
    "-uroot",
    "--single-transaction",
    "--no-tablespaces",
    "--set-gtid-purged=OFF",
    "--order-by-primary",
    "--skip-comments",
    db,
  ]);
const backup = dump(source);
sql(copy, backup);
assert.ok(
  dump(copy) === backup,
  "T4 backup must restore unchanged before adding optional history",
);
const stats = (db) =>
  sql(
    db,
    `SELECT (SELECT quantity FROM carts WHERE user_id=1 AND product_id=15),
(SELECT COUNT(*) FROM orders),(SELECT COUNT(*) FROM order_details),(SELECT COUNT(*) FROM order_histories),
(SELECT SUM(quantity) FROM products),(SELECT COUNT(*) FROM orders WHERE order_code='QA-T4' AND total_amount=10000)`,
  );
assert.equal(stats(copy), "3\t1\t1\t1\t149\t1");
sql(copy, read("04-history"));
assert.equal(stats(copy), "3\t33\t33\t91\t149\t1");
// Apply only the schema upgrade. A real store must never receive the demo allocation.
sql(copy, read("05-variants"));
assert.equal(stats(copy), "3\t33\t33\t91\t149\t1");
assert.equal(
  sql(
    copy,
    `SELECT (SELECT COUNT(*) FROM carts WHERE size_code=''),
 (SELECT COUNT(*) FROM order_details WHERE size_code=''),
 (SELECT COUNT(*) FROM products WHERE temp_min IS NOT NULL OR temp_max IS NOT NULL),
 (SELECT COUNT(*) FROM product_sizes)`,
  ),
  "1\t33\t0\t0",
);
sql(restore, backup);
assert.ok(
  dump(restore) === backup && dump(source) === backup,
  "Check restore and unchanged source",
);
console.log(
  "PASS T4 snapshot, optional 04 and schema 05 on a copy, 33 orders, 91 events, stock 149, cart 3, verified restore",
);
