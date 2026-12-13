<?php

declare(strict_types=1);

require_once __DIR__ . '/app/common/auth.php';
[, $a] = boot('', ['POST']);
$login = field($a, 'login', 100);
$pass = $a['password'] ?? '';
if (mb_strlen($login) < 4) {
    invalid('login', 'Nhập ít nhất 4 ký tự.');
}
if (!is_string($pass) || mb_strlen($pass) < 6) {
    invalid('password', 'Nhập ít nhất 6 ký tự.');
}
$who = byLogin($login);
if (!$who || !password_verify($pass, $who['password'])) {
    throw new ApiException(401, 'Tài khoản hoặc mật khẩu không đúng.');
}
if ($who['role'] === 'user') {
    if ((int)$who['status'] !== 1) {
        throw new ApiException(403, $who['status'] == 2 ? 'Tài khoản đã bị khóa.' : 'Tài khoản chưa kích hoạt. Vui lòng kiểm tra email.');
    }
    query('UPDATE users SET last_login=NOW() WHERE id=?', [$who['id']]);
}
resetSession();
$current = actor($who['role'], $who['id']);
if (!$current || ($current['session_version'] ?? 0) !== ($who['session_version'] ?? 0)) {
    throw new ApiException(403, 'Tài khoản đã thay đổi. Vui lòng đăng nhập lại.');
}
$_SESSION[$who['role']] = $current + ['role' => $who['role'],'login_at' => date('Y-m-d H:i')];
ok(sessionInfo());
