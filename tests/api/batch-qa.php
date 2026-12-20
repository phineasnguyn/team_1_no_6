<?php

declare(strict_types=1);

// Run from final-api with single-use data, images and logs only.
$localQa = getenv('DB_HOST') === '127.0.0.1' && getenv('SMTP_HOST') === '127.0.0.1'
    && preg_match('/^[a-f0-9]{32}$/D', (string)getenv('WINTER_QA_ID'))
    && preg_match('/^[1-9][0-9]{3,4}$/D', (string)getenv('DB_PORT')) && getenv('DB_USER') && getenv('DB_USER') !== 'root';
$composeQa = getenv('DB_HOST') === 'db' && getenv('SMTP_HOST') === 'mail' && getenv('SMTP_PORT') === '1025';
$windows = PHP_OS_FAMILY === 'Windows' && $localQa;
if (
    PHP_SAPI !== 'cli' || getenv('TEST_DB') !== 'isolated' || getenv('DB_NAME') !== 'winter_test'
    || (!$composeQa && !$windows) || getenv('SMTP_USER') || getenv('SMTP_PASSWORD')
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

require_once 'app/common/upload.php';

const QA_LOG = 'batch/log/delete_inactive_users.log';
function readBatchLog(): array
{
    return is_file(QA_LOG) ? file(QA_LOG, FILE_IGNORE_NEW_LINES) : [];
}

function runBatch(int $clock, int $deleted, bool $waitForActivation = false, bool $failPhoto = false): void
{
    $before = readBatchLog();
    // Use the actual entry point with a fixed MySQL session clock, including at exactly 24h.
    $script = 'require "app/common/db.php"; db()->exec("SET timestamp=' . $clock . '"); require "batch/delete_inactive_users.php";';
    $command = $failPhoto
        ? [PHP_BINARY, '-d', 'disable_functions=unlink', '-r', 'function unlink($path) {return false;} ' . $script]
        : [PHP_BINARY, '-r', $script];
    // Windows has no POSIX directory modes. Simulate denial in this child only.
    if (PHP_OS_FAMILY === 'Windows' && $deleted === -2) {
        $command = [PHP_BINARY, '-d', 'disable_functions=is_writable', '-r', 'function is_writable($path) {return false;} ' . $script];
    }
    $child = proc_open($command, [1 => ['pipe','w'], 2 => ['pipe','w']], $pipes);
    verifyQa(is_resource($child), 'Cannot start CLI');
    try {
        if ($waitForActivation) {
            for ($i = 0; $i < 200; $i++) {
                if (batchWaiting()) {
                    db()->commit();
                    break;
                }
                usleep(20000);
            }
            verifyQa(!db()->inTransaction(), 'No waiting batch observed');
        }
    } finally {
        if (db()->inTransaction()) {
            db()->rollBack();
        }
        $stdout = stream_get_contents($pipes[1]);
        $stderr = stream_get_contents($pipes[2]);
        fclose($pipes[1]);
        fclose($pipes[2]);
        $exit = proc_close($child);
    }
    $error = $deleted < 0 || $failPhoto;
    $failure = match (true) {
        $failPhoto => 'ERROR photo cleanup failed after deleting 1 users',
        $deleted === -2 => 'ERROR photo directory unavailable',
        default => 'ERROR database cleanup failed',
    };
    verifyQa($exit === ($error ? 1 : 0) && $stdout === '', 'Unexpected CLI exit or output');
    verifyQa($error ? str_contains($stderr, $failure) : $stderr === '', 'Unexpected error log');
    $after = readBatchLog();
    verifyQa(count($after) === count($before) + 1 && array_slice($after, 0, -1) === $before, 'Expected one new log entry');
    $suffix = $error ? $failure : "deleted $deleted users";
    verifyQa((bool)preg_match('/^\d{4}-\d\d-\d\d \d\d:\d\d:\d\d  ' . $suffix . '$/D', end($after)), 'Bad log line');
    echo "PASS exit=$exit, $suffix\n";
}

function batchWaiting(): bool
{
    return (bool)row("SELECT 1 FROM performance_schema.data_lock_waits w JOIN performance_schema.data_locks l
        ON w.BLOCKING_ENGINE_LOCK_ID=l.ENGINE_LOCK_ID WHERE l.OBJECT_SCHEMA='winter_test'
        AND l.OBJECT_NAME='users' AND l.THREAD_ID=PS_CURRENT_THREAD_ID() LIMIT 1");
}

// Requires an exclusive QA project. Never run alongside other jobs.
verifyQa(getenv('BATCH_QA') === 'disposable', 'Dedicated QA only');
if ($windows) {
    verifyQa((string)db()->query('SELECT @@port')->fetchColumn() === getenv('DB_PORT'), 'Wrong DB port');
    if (!is_dir('batch/log')) {
        verifyQa(mkdir('batch/log', 0750), 'Cannot create QA log directory');
    }
} else {
    verifyQa(posix_getpwuid(posix_geteuid())['name'] === 'www-data', 'Run as www-data');
}
verifyQa(!batchWaiting() && is_writable(UPLOAD_DIR) && is_writable('batch/log'), 'Check lock permissions and folders');
verifyQa(!file_exists(QA_LOG) || is_writable(QA_LOG), 'Existing log must be writable by the CLI user');
$clock = (int)row('SELECT UNIX_TIMESTAMP() t')['t'];
query("SET timestamp=$clock");
verifyQa(!row('SELECT id FROM users WHERE status=0 AND created<NOW()-INTERVAL 1 DAY LIMIT 1'), 'Unrelated expired users');
$fixtures = [];
$guardOrder = null;
function addFixture(int $hours, int $status = 0): int
{
    global $fixtures;
    $tag = bin2hex(random_bytes(16));
    $file = $tag . '.jpg';
    query(
        'INSERT INTO users(email,name,password,avatar,status,created) VALUES(?,?,?,?,?,NOW()-INTERVAL ? HOUR)',
        ["$tag@example.test",'QA batch','disabled',$file,$status,$hours]
    );
    $id = (int)db()->lastInsertId();
    $fixtures[$id] = $file;
    verifyQa(copy('web/collection/12.jpg', UPLOAD_DIR . $file), 'Test photo');
    return $id;
}
function checkFixture(int $id, ?int $status): void
{
    global $fixtures;
    clearstatcache();
    $user = row('SELECT status,avatar FROM users WHERE id=?', [$id]);
    verifyQa(($user['status'] ?? null) === $status, 'Unexpected account state');
    verifyQa($user === null || $user['avatar'] === $fixtures[$id], 'Avatar changed');
    verifyQa(is_file(UPLOAD_DIR . $fixtures[$id]) === ($status !== null), 'Unexpected photo state');
}

try {
    $young = addFixture(23);
    $boundary = addFixture(24);
    $expired = addFixture(25);
    $locked = addFixture(25, 2);
    $activating = addFixture(25);
    db()->beginTransaction();
    query('UPDATE users SET status=1 WHERE id=? AND status=0', [$activating]);
    runBatch($clock, 1, true);
    runBatch($clock, 0);
    checkFixture($young, 0);
    checkFixture($boundary, 0);
    checkFixture($expired, null);
    checkFixture($locked, 2);
    checkFixture($activating, 1);
    echo "PASS 23h, 24h, 25h, locked account, concurrent activation, avatars and repeat\n";

    $denied = addFixture(25);
    $mode = fileperms(UPLOAD_DIR) & 0777;
    try {
        if (!$windows) {
            verifyQa(chmod(UPLOAD_DIR, 0555), 'Cannot simulate read-only QA directory');
        }
        runBatch($clock, -2);
    } finally {
        if (!$windows) {
            verifyQa(chmod(UPLOAD_DIR, $mode), 'Cannot restore QA permissions');
        }
    }
    checkFixture($denied, 0);
    echo "PASS inaccessible folder prevents deletion before commit\n";

    runBatch($clock, 1, false, true);
    verifyQa(!row('SELECT id FROM users WHERE id=?', [$denied]), 'Database was already committed');
    verifyQa(is_file(UPLOAD_DIR . $fixtures[$denied]), 'Photo failure not reproduced');
    echo "PASS post-commit photo failure reported separately\n";

    // A real FK rejection on the second row must undo deletion of the first.
    $first = addFixture(25);
    $protected = addFixture(25);
    query(
        'INSERT INTO orders(order_code,user_id,receiver_name,phone,address,total_amount) VALUES(?,?,?,?,?,?)',
        ['QA' . bin2hex(random_bytes(8)),$protected,'QA','0900000000','QA',1]
    );
    $guardOrder = (int)db()->lastInsertId();
    runBatch($clock, -1);
    checkFixture($first, 0);
    checkFixture($protected, 0);
    echo "PASS rollback retains both users and both photos on FK failure\n";
} finally {
    if (db()->inTransaction()) {
        db()->rollBack();
    }
    if ($guardOrder !== null) {
        query('DELETE FROM orders WHERE id=? AND user_id=?', [$guardOrder,$protected]);
    }
    foreach ($fixtures as $id => $file) {
        query('DELETE FROM users WHERE id=? AND avatar=?', [$id,$file]);
        removeImage($file);
    }
}
