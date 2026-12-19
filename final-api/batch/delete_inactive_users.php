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
$expired = null;
try {
    $expired = transaction(function () {
        $items = query('SELECT id,avatar FROM users WHERE status=0 AND created<NOW()-INTERVAL 1 DAY ORDER BY id FOR UPDATE')->fetchAll();
        if (
            array_filter(array_column($items, 'avatar'))
            && (!is_dir(UPLOAD_DIR) || !is_writable(UPLOAD_DIR) || (PHP_OS_FAMILY !== 'Windows' && !is_executable(UPLOAD_DIR)))
        ) {
            throw new DomainException('Photo directory unavailable');
        }
        foreach ($items as $item) {
            query('DELETE FROM users WHERE id=? AND status=0 AND created<NOW()-INTERVAL 1 DAY', [$item['id']]);
        }
        return $items;
    });
} catch (Throwable $error) {
    $message = $error instanceof DomainException ? 'ERROR photo directory unavailable' : 'ERROR database cleanup failed';
    $code = 1;
}
if ($expired !== null) {
    // The transaction is committed. Attempt every photo even when one fails.
    $code = 0;
    foreach ($expired as $item) {
        try {
            if (!removeImage($item['avatar'])) {
                $code = 1;
            }
        } catch (Throwable $error) {
            $code = 1;
        }
    }
    $message = ($code ? 'ERROR photo cleanup failed after deleting ' : 'deleted ') . count($expired) . ' users';
}
if ($code) {
    error_log($message);
}
$line = date('Y-m-d H:i:s') . '  ' . $message . PHP_EOL;
if (fwrite($log, $line) !== strlen($line) || !fflush($log)) {
    error_log('Cannot write complete batch log');
    $code = 1;
}
fclose($log);
exit($code);
