<?php

declare(strict_types=1);

// Run from final-api with the isolated QA database. Only this connection sees the fixed time.
if (PHP_SAPI !== 'cli' || getenv('TEST_DB') !== 'isolated' || getenv('DB_NAME') !== 'winter_test') {
    throw new RuntimeException('Requires the isolated CLI test environment.');
}
require_once 'app/common/auth.php';
require_once 'app/model/accounts.php';

function checkActivation(bool $condition): void
{
    if (!$condition) {
        throw new RuntimeException('Unexpected activation result.');
    }
}

checkActivation(db()->query('SELECT DATABASE()')->fetchColumn() === 'winter_test');
db()->beginTransaction();
try {
    db()->exec('SET SESSION timestamp = 1800000000');
    foreach ([-1, 0, 1] as $offset) {
        $token = bin2hex(random_bytes(32));
        $email = bin2hex(random_bytes(12)) . '@example.test';
        query(
            "INSERT INTO users (email, name, password, activation_token, created, token_expired)
             VALUES (?, 'QA', 'disabled', ?, NOW() - INTERVAL 1 DAY + INTERVAL ? SECOND, NOW() + INTERVAL ? SECOND)",
            [$email, $token, $offset, $offset]
        );
        $code = 200;
        try {
            activateAccount($token);
        } catch (ApiException $error) {
            $code = $error->status;
            checkActivation($error->getMessage() === 'Liên kết kích hoạt đã hết hạn. Vui lòng đăng ký lại.');
        }
        $user = row('SELECT status, activation_token, token_expired FROM users WHERE email=?', [$email]);
        if ($offset < 0) {
            checkActivation($code === 410 && $user['status'] === 0);
            checkActivation($user['activation_token'] === $token && $user['token_expired'] !== null);
        } else {
            checkActivation($code === 200 && $user['status'] === 1);
            checkActivation($user['activation_token'] === '' && $user['token_expired'] === null);
        }
        echo "PASS expiry minus now = $offset second(s), HTTP $code\n";
    }
} finally {
    db()->rollBack();
    db()->exec('SET SESSION timestamp = DEFAULT');
}
