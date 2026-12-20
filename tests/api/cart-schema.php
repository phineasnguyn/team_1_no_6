<?php

declare(strict_types=1);

// CLI only. Use a disposable QA database, as auto-increment counters can advance.
$database = getenv('DB_NAME');
$localQa = getenv('DB_HOST') === '127.0.0.1' && getenv('SMTP_HOST') === '127.0.0.1'
    && preg_match('/^[a-f0-9]{32}$/D', (string)getenv('WINTER_QA_ID'))
    && preg_match('/^[1-9][0-9]{3,4}$/D', (string)getenv('DB_PORT')) && getenv('DB_USER') && getenv('DB_USER') !== 'root';
$composeQa = getenv('DB_HOST') === 'db' && getenv('SMTP_HOST') === 'mail' && getenv('SMTP_PORT') === '1025';
if (
    PHP_SAPI !== 'cli' || getenv('TEST_DB') !== 'isolated'
    || !in_array($database, ['winter_test', 'winter_test_upgrade'], true)
    || (!$composeQa && !$localQa) || getenv('SMTP_USER') || getenv('SMTP_PASSWORD')
) {
    throw new RuntimeException('Requires isolated QA and Mailpit.');
}
require_once 'app/common/db.php';

function expectCartError(PDOStatement $statement, array $params, int $code): void
{
    try {
        $statement->execute($params);
    } catch (PDOException $error) {
        if (($error->errorInfo[1] ?? null) === $code) {
            return;
        }
        throw $error;
    }
    throw new RuntimeException("Expected MySQL error $code");
}

$db = db();
if ($db->query('SELECT DATABASE()')->fetchColumn() !== $database) {
    throw new RuntimeException('Unexpected database');
}
$db->beginTransaction();
try {
    $pair = $db->query(
        'SELECT u.id, p.id FROM users u CROSS JOIN products p
         WHERE NOT EXISTS (SELECT 1 FROM carts c WHERE c.user_id=u.id AND c.product_id=p.id)
         ORDER BY u.id,p.id LIMIT 1'
    )->fetch(PDO::FETCH_NUM);
    if (!$pair) {
        throw new RuntimeException('QA needs an unused user/product pair');
    }
    [$user, $product] = $pair;
    $add = $db->prepare('INSERT INTO carts(user_id,product_id) VALUES(?,?)');
    $add->execute($pair);
    $read = $db->prepare('SELECT quantity FROM carts WHERE user_id=? AND product_id=?');
    $read->execute($pair);
    if ((int)$read->fetchColumn() !== 1) {
        throw new RuntimeException('Expected quantity 1');
    }
    expectCartError($add, $pair, 1062);
    $change = $db->prepare('UPDATE carts SET quantity=? WHERE user_id=? AND product_id=?');
    foreach ([0, -1] as $invalid) {
        expectCartError($change, [$invalid, $user, $product], 3819);
    }
    $change->execute([2, $user, $product]);
    $read->execute($pair);
    if ((int)$read->fetchColumn() !== 2) {
        throw new RuntimeException('Explicit quantity was not saved');
    }
    expectCartError($add, [-1, $product], 1452);
    expectCartError($add, [$user, -1], 1452);
} finally {
    $db->rollBack();
}
$read->execute($pair);
if ($read->fetchColumn() !== false) {
    throw new RuntimeException('Unexpected row after rollback');
}
echo "PASS DEFAULT 1, UNIQUE, CHECK, both foreign keys and rollback\n";
