<?php

declare(strict_types=1);

require_once __DIR__ . '/../app/common/auth.php';
require_once __DIR__ . '/../app/model/accounts.php';
[,$input] = boot('', ['POST']);
if (is_string($input['email'] ?? '') && mb_trim($input['email'] ?? '') === '') {
    invalid('email', 'Hãy nhập email.');
}
$email = emailField($input);
$_SESSION['attempts'] = array_filter($_SESSION['attempts'] ?? [], fn($at)=>$at > time() - 600);
if (count($_SESSION['attempts']) >= 5) {
    throw new ApiException(429, 'Vui lòng thử lại sau.');
}
$_SESSION['attempts'][] = time();
query('UPDATE users SET reset_requested=1,reset_requested_at=NOW() WHERE email=? AND status=1', [$email]);
ok(null, 'Đã ghi nhận yêu cầu. Nếu email đã đăng ký, mật khẩu mới sẽ được gửi sau khi quản trị viên xác nhận.');
