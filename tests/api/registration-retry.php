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

$key = bin2hex(random_bytes(16));
$email = 'qa-' . $key . '@example.test';
$password = 'Test9' . substr($key, 0, 10);
$data = ['email' => $email, 'password' => $password, 'confirm' => $password, 'name' => 'QA'];
$avatar = $key . '.jpg';
$load = fn() => row('SELECT id,status,avatar FROM users WHERE email=?', [$email]);
verifyQa(!$load() && !file_exists(UPLOAD_DIR . $avatar), 'Collision');
$port = getenv('SMTP_PORT');
try {
    putenv('SMTP_PORT=1');
    $unavailable = function () use ($data) {
        try {
            registerAccount($data);
            throw new RuntimeException('Expected mail failure');
        } catch (ApiException $e) {
            verifyQa($e->status === 503 && str_contains($e->getMessage(), 'email kích hoạt'), 'SMTP message');
        }
    };
    $unavailable();
    verifyQa(!$load(), 'Failed registration must roll back');
    copy('web/collection/14.jpg', UPLOAD_DIR . $avatar);
    query(
        'INSERT INTO users(email,password,name,status,avatar,created,token_expired)
         VALUES(?,?,?,0,?,NOW()-INTERVAL 25 HOUR,NOW()-INTERVAL 1 HOUR)',
        [$email,password_hash($password, PASSWORD_DEFAULT),'QA',$avatar]
    );
    $old = $load();
    registerAccount($data + ['preview' => true]);
    verifyQa($load() === $old && is_file(UPLOAD_DIR . $avatar), 'Preview must not modify expired account');
    $unavailable();
    verifyQa($load() === $old && is_file(UPLOAD_DIR . $avatar), 'Failed retry must keep original account and photo');
    putenv('SMTP_PORT=' . $port);
    registerAccount($data);
    $fresh = $load();
    verifyQa($fresh && $fresh['id'] !== $old['id'] && $fresh['status'] === 0, 'Expected new pending account');
    verifyQa(!is_file(UPLOAD_DIR . $avatar), 'Old photo remains');
    foreach ([true,false] as $preview) {
        try {
            registerAccount($data + ['preview' => $preview]);
            throw new RuntimeException('Expected duplicate');
        } catch (ApiException $e) {
            verifyQa($e->status === 422 && isset($e->errors['email']), 'Missing duplicate error');
        }
    }
    echo "PASS registration rollback, 25h replacement and avatar, duplicate on both steps\n";
} finally {
    putenv('SMTP_PORT=' . $port);
    query('DELETE FROM users WHERE email=? AND status=0', [$email]);
    removeImage($avatar);
}
