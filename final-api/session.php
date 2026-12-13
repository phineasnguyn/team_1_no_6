<?php

declare(strict_types=1);

require_once __DIR__ . '/app/common/auth.php';
boot();
if (getenv('DB_NAME') === 'winter_test' && !getenv('SMTP_USER') && in_array(getenv('SMTP_HOST'), ['mail','127.0.0.1'], true)) {
    header('X-Winter-Test: isolated');
}
ok(sessionInfo());
