<?php

declare(strict_types=1);

// Run from final-api with a QA-only connection. All fixtures roll back.
if (PHP_SAPI !== 'cli' || getenv('TEST_DB') !== 'isolated' || getenv('DB_NAME') !== 'winter_test') {
    throw new RuntimeException('Requires isolated QA.');
}
require_once 'app/common/auth.php';
require_once 'app/model/order.php';

function verifyOrders(bool $ok, string $case): void
{
    if (!$ok) {
        throw new RuntimeException($case);
    }
}
verifyOrders(db()->query('SELECT DATABASE()')->fetchColumn() === 'winter_test', 'QA only');
$admin = ['role' => 'admin', 'id' => 1];
$user = ['role' => 'user', 'id' => 1];
$prefix = 'QA' . bin2hex(random_bytes(4));
db()->beginTransaction();
try {
    $owner = row('SELECT email, name FROM users WHERE id=?', [1]);
    $ids = [];
    for ($i = 0; $i <= 13; $i++) {
        $created = match ($i) {
            0 => '2001-01-01 23:59:59',
            1 => '2001-01-02 00:00:00',
            12 => '2001-01-02 23:59:59',
            13 => '2001-01-03 00:00:00',
            default => '2001-01-02 12:00:00',
        };
        query(
            "INSERT INTO orders(order_code,user_id,receiver_name,phone,address,total_amount,status,created)
             VALUES(?,1,'Người nhận QA','0904321123','QA',?,?,?)",
            [$prefix . '-' . $i, 1000 * $i, $i === 3 ? 9 : ($i % 2 + 1), $created]
        );
        $ids[] = (int)db()->lastInsertId();
    }
    $range = ['from' => '2001-01-02', 'to' => '2001-01-02', 'status' => '1,2,9'];
    foreach ([$prefix, $owner['name'], $owner['email'], 'nhận QA', '043211'] as $keyword) {
        $_GET = $range + ['q' => $keyword];
        $first = orders($admin);
        $_GET['page'] = 2;
        $last = orders($admin);
        verifyOrders($first['pagination']['total'] === 12 && count($last['items']) === 2, 'filters');
        verifyOrders($first['items'][0]['id'] === $ids[1] && $last['items'][1]['id'] === $ids[12], 'day limits');
        verifyOrders((int)$first['amount'] === 75000 && (int)$last['amount'] === 75000, 'amount');
    }
    $_GET = $range + ['q' => $prefix . '-absent'];
    $empty = orders($admin);
    verifyOrders($empty['pagination']['total'] === 0 && (int)$empty['amount'] === 0, 'no keyword match');
    $_GET = $range;
    $_GET['status'] = '1,2';
    verifyOrders(orders($admin)['pagination']['total'] === 11, 'multiple statuses');
    foreach (['from' => '2001-02-29', 'to' => '0'] as $key => $bad) {
        $_GET = [$key => $bad];
        try {
            orders($admin);
            throw new RuntimeException('Expected invalid date');
        } catch (ApiException $e) {
            verifyOrders($e->status === 422 && isset($e->errors[$key]), "invalid $key");
        }
    }
    $_GET = ['to' => '9999-12-31', 'q' => $prefix, 'status' => 'all'];
    verifyOrders(orders($admin)['pagination']['total'] === 14, 'maximum day');
    echo "PASS day boundaries, 5 keys, multiple statuses and sum across pages\n";
    foreach ([['last', 2], ['first', 1], ['second', 1]] as [$note, $hour]) {
        query(
            'INSERT INTO order_histories(order_id,to_status,actor_type,actor_id,note,created)
             VALUES(?,1,1,1,?,TIMESTAMP(?,MAKETIME(?,0,0)))',
            [$ids[1], $note, '2001-01-02', $hour]
        );
    }
    foreach ([$admin, $user] as $actor) {
        $notes = array_column(detail($ids[1], $actor)['history'], 'note');
        verifyOrders($notes === ['first', 'second', 'last'], 'order by created then id for ' . $actor['role']);
    }
    echo "PASS both roles see backfilled events in time order, ties by id\n";
} finally {
    db()->rollBack();
}
