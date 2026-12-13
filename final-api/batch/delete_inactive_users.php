<?php

declare(strict_types=1);

if (PHP_SAPI !== 'cli') {
    http_response_code(404);
    exit;
}
require_once __DIR__ . '/../app/common/db.php';
require_once __DIR__ . '/../app/common/upload.php';
require_once __DIR__ . '/../app/model/store.php';
date_default_timezone_set('Asia/Ho_Chi_Minh');
$folder = __DIR__ . '/log';
if (!is_dir($folder) && !mkdir($folder, 0750, true) && !is_dir($folder)) {
    error_log('Cannot open batch log');
    exit(1);
}
$log = fopen($folder . '/delete_inactive_users.log', 'ab');
if (!$log || !flock($log, LOCK_EX)) {
    error_log('Cannot lock batch log');
    exit(1);
}
try {
    $expired = transaction(function () {
        $items = query('SELECT id,avatar FROM users WHERE status=0 AND created<NOW()-INTERVAL 1 DAY ORDER BY id FOR UPDATE')->fetchAll();
        foreach ($items as $item) {
            query('DELETE FROM users WHERE id=? AND status=0 AND created<NOW()-INTERVAL 1 DAY', [$item['id']]);
        }
        return $items;
    });
    foreach ($expired as $item) {
        removeImage($item['avatar']);
    }
    $message = 'deleted ' . count($expired) . ' users';
    $code = 0;
} catch (Throwable $error) {
    $message = 'ERROR database cleanup failed';
    error_log($message);
    $code = 1;
}
if (fwrite($log, date('Y-m-d H:i:s') . '  ' . $message . PHP_EOL) === false) {
    $code = 1;
}
fclose($log);
exit($code);
