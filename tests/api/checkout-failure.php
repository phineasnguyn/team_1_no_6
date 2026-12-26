<?php

declare(strict_types=1);

// Run from final-api inside the test container. Never use a live SMTP account.
$localQa = getenv('DB_HOST') === '127.0.0.1' && getenv('SMTP_HOST') === '127.0.0.1'
    && preg_match('/^[a-f0-9]{32}$/D', (string)getenv('WINTER_QA_ID'))
    && preg_match('/^[1-9][0-9]{3,4}$/D', (string)getenv('DB_PORT')) && getenv('DB_USER') && getenv('DB_USER') !== 'root';
$composeQa = getenv('DB_HOST') === 'db' && getenv('SMTP_HOST') === 'mail' && getenv('SMTP_PORT') === '1025';
if (
    PHP_SAPI !== 'cli' || getenv('TEST_DB') !== 'isolated' || getenv('DB_NAME') !== 'winter_test'
    || (!$composeQa && !$localQa) || getenv('SMTP_USER') || getenv('SMTP_PASSWORD')
) {
    throw new RuntimeException('Requires isolated QA and Mailpit.');
}
require_once 'app/common/auth.php';

function verifyQa(bool $condition, string $case): void
{
    if (!$condition) {
        throw new RuntimeException($case);
    }
}
verifyQa(db()->query('SELECT DATABASE()')->fetchColumn() === 'winter_test', 'QA only');
require_once 'app/model/order.php';

// Session-local tables shadow the real tables only on this connection.
foreach (['products','product_sizes','carts','orders','order_details','order_histories'] as $table) {
    $ddl = db()->query("SHOW CREATE TABLE $table")->fetch(PDO::FETCH_NUM)[1];
    $ddl = preg_replace('/,\\s*CONSTRAINT [^\\n]+ FOREIGN KEY [^\\n,]+/', '', $ddl);
    db()->exec(str_replace('CREATE TABLE ', 'CREATE TEMPORARY TABLE ', $ddl));
}
$who = actor('user', 1) + ['role' => 'user'];
$category = row('SELECT id FROM categories WHERE visible_flag=1 LIMIT 1');
query(
    'INSERT INTO products(id,category_id,name,description,quantity,price,avatar) VALUES(1,?,?,?,?,?,?)',
    [$category['id'],'QA','QA',8,1000,'']
);
query("INSERT INTO product_sizes(product_id,size_code,quantity) VALUES(1,'M',3),(1,'L',5)");
query("INSERT INTO carts(user_id,product_id,size_code,quantity) VALUES(1,1,'M',2)");
$sizeStock = fn() => (int)row("SELECT quantity FROM product_sizes WHERE product_id=1 AND size_code='M'")['quantity'];
$shipping = ['receiver_name' => 'QA', 'phone' => '0900000000', 'address' => 'QA'];
$order = $shipping + ['version' => checkout($who, $shipping + ['preview' => true])['version']];
db()->exec('ALTER TABLE order_histories ADD CONSTRAINT qa_reject_history CHECK (to_status <> 1)');
try {
    checkout($who, $order);
    throw new RuntimeException('Expected history error');
} catch (PDOException $e) {
    verifyQa(($e->errorInfo[1] ?? null) === 3819, 'Expected failing CHECK');
}
$stock = fn() => (int)row('SELECT quantity FROM products WHERE id=1')['quantity'];
verifyQa(!db()->inTransaction() && $stock() === 8 && $sizeStock() === 3 && cartState(1)['count'] === 2, 'Stock/cart not restored');
foreach (['orders','order_details','order_histories'] as $table) {
    verifyQa(!row("SELECT id FROM $table LIMIT 1"), "Partial $table");
}
db()->exec('ALTER TABLE order_histories DROP CHECK qa_reject_history');
echo "PASS forced history failure rolls back size and total stock, cart, orders and lines\n";
$port = getenv('SMTP_PORT');
try {
    putenv('SMTP_PORT=1');
    $receipt = checkout($who, $order);
    verifyQa(!$receipt['mail_sent'] && $stock() === 6 && $sizeStock() === 1 && cartState(1)['count'] === 0, 'Lost committed order');
    verifyQa($receipt['created'] === row('SELECT created FROM orders WHERE id=?', [$receipt['id']])['created'], 'DB date');
    try {
        checkout($who, $order);
        throw new RuntimeException('Duplicate accepted');
    } catch (ApiException $e) {
        verifyQa($e->status === 409, 'Empty cart must fail');
    }
    verifyQa((int)query('SELECT COUNT(*) FROM orders')->fetchColumn() === 1 && $stock() === 6, 'Duplicate');
    echo "PASS SMTP failure after commit, one order, one deduction\n";
} finally {
    putenv('SMTP_PORT=' . $port);
}
