<?php

declare(strict_types=1);

require_once __DIR__ . '/../common/mail.php';
require_once __DIR__ . '/../common/upload.php';
function emailField(array $a): string
{
    $email = field($a, 'email', 100);
    if (!filter_var($email, FILTER_VALIDATE_EMAIL)) {
        invalid('email', 'Email không đúng định dạng.');
    }
    return $email;
}
function strongPassword(array $a): string
{
    $pw = $a['password'] ?? null;
    if (!is_string($pw) || mb_strlen($pw) < 8 || mb_strlen($pw) > 32 || strlen($pw) > 72 || str_contains($pw, chr(0)) || !preg_match('/[a-zA-Z]/', $pw) || !preg_match('/\d/', $pw)) {
        invalid('password', 'Mật khẩu từ 8 đến 32 ký tự, bao gồm chữ và số.');
    }
    if ($pw !== ($a['confirm'] ?? '')) {
        invalid('confirm', 'Mật khẩu nhập lại không khớp.');
    }
    return $pw;
}
function registerAccount(array $a): void
{
    $email = emailField($a);
    $name = field($a, 'name', 50);
    $pw = strongPassword($a);
    $existing = row('SELECT id,avatar,(status=0 AND created<NOW()-INTERVAL 1 DAY) AS expired FROM users WHERE email=?', [$email]);
    if ($existing && !$existing['expired']) {
        invalid('email', 'Email đã được đăng ký.');
    }
    $file = imageInput(false, preview($a));
    if (preview($a)) {
        return;
    }
    try {
        transaction(function () use ($email, $name, $pw, $existing, $file) {
            if ($existing) {
                query('DELETE FROM users WHERE id=? AND status=0 AND created<NOW()-INTERVAL 1 DAY', [$existing['id']]);
            }
            $token = bin2hex(random_bytes(32));
            query('INSERT INTO users(email,name,password,avatar,activation_token,token_expired) VALUES(?,?,?,?,?,NOW()+INTERVAL 1 DAY)', [$email,$name,password_hash($pw, PASSWORD_DEFAULT),$file,$token]);
            $base = rtrim(getenv('APP_URL') ?: 'http://127.0.0.1:5173', '/');
            requiredMail($email, 'Kích hoạt tài khoản', "Xin chào $name,\nKích hoạt tài khoản trong 24 giờ tại:\n$base/#/activate?token=$token\nNếu bạn không đăng ký, hãy bỏ qua thư này.");
        });
    } catch (Throwable $e) {
        removeImage($file);
        if ($e->getCode() === '23000') {
            invalid('email', 'Email đã được đăng ký.');
        }throw $e;
    }
    removeImage($existing['avatar'] ?? null);
}
function activateAccount(mixed $token): void
{
    $invalid = 'Liên kết kích hoạt không hợp lệ hoặc đã được sử dụng.';
    if (!is_string($token) || !preg_match('/^[a-f0-9]{64}$/D', $token)) {
        throw new ApiException(422, $invalid);
    }
    // Consume the token atomically. A second session cannot activate the same account again.
    $updated = query(
        "UPDATE users SET status=1, activation_token='', token_expired=NULL
         WHERE CAST(activation_token AS BINARY)=? AND status=0 AND token_expired>=NOW()",
        [$token]
    );
    if ($updated->rowCount() === 1) {
        return;
    }
    $expired = row(
        'SELECT id FROM users WHERE CAST(activation_token AS BINARY)=? AND status=0 AND token_expired<NOW()',
        [$token]
    );
    if ($expired) {
        throw new ApiException(410, 'Liên kết kích hoạt đã hết hạn. Vui lòng đăng ký lại.');
    }
    throw new ApiException(422, $invalid);
}
function manageUser(array $a): void
{
    $id = positive_integer($a['id'] ?? null, 'id');
    $action = $a['action'] ?? '';
    $removed = transaction(function () use ($id, $action) {
        $user = row('SELECT id,email,name,status,avatar,reset_requested FROM users WHERE id=? FOR UPDATE', [$id]);
        if (!$user) {
            throw new ApiException(404, 'Không tìm thấy tài khoản.');
        }
        if ($action === 'delete') {
            if (row('SELECT id FROM orders WHERE user_id=? LIMIT 1', [$id])) {
                throw new ApiException(409, 'User đã có đơn hàng. Hãy khóa tài khoản.');
            }
            query('DELETE FROM users WHERE id=?', [$id]);
            return $user['avatar'];
        }
        if ($action === 'reset' && $user['reset_requested'] && $user['status'] == 1) {
            $pool = 'ABCDEFGHJKLMNPQRSTUVWXYZabcdefghijkmnopqrstuvwxyz23456789';
            do {
                    $pw = '';
                for ($i = 0; $i < 10; $i++) {
                    $pw .= $pool[random_int(0, strlen($pool) - 1)];
                }
            } while (!preg_match('/[a-z]/', $pw) || !preg_match('/[A-Z]/', $pw) || !preg_match('/[0-9]/', $pw));
            query('UPDATE users SET password=?,session_version=session_version+1,reset_requested=0,reset_requested_at=NULL WHERE id=? AND reset_requested=1', [password_hash($pw, PASSWORD_DEFAULT),$id]);
            requiredMail($user['email'], 'Mật khẩu mới', "Xin chào {$user['name']},\nMật khẩu mới: $pw\nVui lòng đổi ngay trong Hồ sơ. Nếu bạn không yêu cầu, hãy liên hệ quản trị viên.");
            return null;
        }
        $status = $action === 'lock' ? 2 : ($action === 'unlock' ? 1 : 0);
        if (!$status || query('UPDATE users SET status=?,session_version=session_version+1 WHERE id=? AND status=?', [$status,$id,3 - $status])->rowCount() !== 1) {
            throw new ApiException(409, 'Thao tác không hợp lệ hoặc đã được xử lý.');
        }
        return null;
    });
    removeImage($removed);
}
