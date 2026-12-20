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
require_once 'app/model/accounts.php';
$email = 'reset-' . bin2hex(random_bytes(8)) . '@example.test';
$old = bin2hex(random_bytes(10));
query(
    'INSERT INTO users(email,password,name,status,reset_requested,reset_requested_at) VALUES(?,?,?,1,1,NOW())',
    [$email,password_hash($old, PASSWORD_DEFAULT),'QA']
);
$id = (int)db()->lastInsertId();
$read = fn() => row('SELECT password,session_version,reset_requested,reset_requested_at FROM users WHERE id=?', [$id]);
$port = getenv('SMTP_PORT');
try {
    $before = $read();
    putenv('SMTP_PORT=1');
    try {
        manageUser(['id' => $id, 'action' => 'reset']);
        throw new RuntimeException('Expected failure');
    } catch (ApiException $e) {
        verifyQa($e->status === 503 && $e->getMessage() === 'Không gửi được email, vui lòng thử lại.', 'Unexpected response');
    }
    verifyQa(!db()->inTransaction() && $before === $read() && password_verify($old, $read()['password']), 'Reset rollback');
    echo "PASS failed reset preserves password, session and request\n";
} finally {
    putenv('SMTP_PORT=' . $port);
    query('DELETE FROM users WHERE id=? AND email=?', [$id,$email]);
}
