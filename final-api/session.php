<?php

declare(strict_types=1);

require_once __DIR__ . '/app/common/auth.php';
boot();
// The random run ID distinguishes the two local QA workers from demo servers.
$qa = getenv('WINTER_QA_ID');
if (
    PHP_SAPI === 'cli-server' && $qa && preg_match('/^[a-f0-9]{32}$/D', $qa)
    && getenv('DB_HOST') === '127.0.0.1' && getenv('DB_NAME') === 'winter_test'
    && getenv('SMTP_HOST') === '127.0.0.1' && !getenv('SMTP_USER') && !getenv('SMTP_PASSWORD')
    && db()->query('SELECT DATABASE()')->fetchColumn() === 'winter_test'
) {
    header('X-Winter-Test: isolated');
    header('X-Winter-Stack: ' . $qa);
    header('X-Winter-DB-Port: ' . db()->query('SELECT @@port')->fetchColumn());
}
ok(sessionInfo());
