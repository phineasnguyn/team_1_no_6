<?php

declare(strict_types=1);

require_once __DIR__ . '/../app/common/auth.php';
boot();
$token = field($_GET, 'token', 64);
if (preg_match('/^[a-f0-9]{64}$/D', $token)) {
    if (query("UPDATE users SET status=1,activation_token=NULL,token_expired=NULL WHERE BINARY activation_token=? AND status=0 AND token_expired>=NOW()", [$token])->rowCount() === 1) {
        ok();
    }
    if (row("SELECT id FROM users WHERE activation_token=? AND status=0 AND token_expired<NOW()", [$token])) {
        throw new ApiException(410, 'Liên kết đã hết hạn. Vui lòng đăng ký lại.');
    }
}
throw new ApiException(422, 'Liên kết kích hoạt không hợp lệ hoặc đã được sử dụng.');
