<?php

declare(strict_types=1);

require_once __DIR__ . '/app/common/auth.php';
[, $a] = boot('', ['POST']);
$login = is_string($a['login'] ?? null) ? mb_trim($a['login']) : '';
$pass = $a['password'] ?? '';
$errors = [];
if ($login === '') {
    $errors['login'] = 'Hãy nhập login id';
} elseif (mb_strlen($login) < 4) {
    $errors['login'] = 'Hãy nhập login id tối thiểu 4 ký tự';
} elseif (mb_strlen($login) > 100) {
    $errors['login'] = 'Login id không được vượt quá 100 ký tự.';
}
// Reject a blank password without trimming spaces from a real password.
if (!is_string($pass) || mb_trim($pass) === '') {
    $errors['password'] = 'Hãy nhập password';
} elseif (mb_strlen($pass) < 6) {
    $errors['password'] = 'Hãy nhập mật khẩu tối thiểu 6 ký tự';
}
if ($errors) {
    throw new ApiException(422, 'Vui lòng kiểm tra các ô đã đánh dấu.', $errors);
}
$who = byLogin($login);
if (!$who || !password_verify($pass, $who['password'])) {
    throw new ApiException(401, 'Tài khoản hoặc mật khẩu không đúng.');
}
if ($who['role'] === 'user') {
    if ((int)$who['status'] !== 1) {
        $message = (int)$who['status'] === 2
            ? 'Tài khoản đã bị khóa. Vui lòng liên hệ quản trị viên.'
            : 'Tài khoản chưa được kích hoạt. Vui lòng kiểm tra email.';
        throw new ApiException(403, $message);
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
