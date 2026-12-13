<?php

declare(strict_types=1);

require_once __DIR__ . '/accounts.php';
function updateProfile(array $who, array $a): array
{
    $id = $who['id'];
    $change = ($a['action'] ?? '') === 'password';
    $file = $change ? null : imageInput(false, false);
    try {
        [$fresh,$old] = transaction(function () use ($who, $id, $a, $file, $change) {
            $user = row('SELECT id,password,avatar FROM users WHERE id=? AND status=1 AND session_version=? FOR UPDATE', [$id,$who['session_version']]);
            if (!$user) {
                throw new ApiException(401, 'Vui lòng đăng nhập lại.');
            }
            if ($change) {
                $current = $a['current'] ?? null;
                if (!is_string($current) || !password_verify($current, $user['password'])) {
                    invalid('current', 'Mật khẩu hiện tại không đúng.');
                }
                $pw = strongPassword($a);
                if (password_verify($pw, $user['password'])) {
                    invalid('password', 'Mật khẩu mới phải khác mật khẩu hiện tại.');
                }
                query('UPDATE users SET password=?,session_version=session_version+1,reset_requested=0,reset_requested_at=NULL WHERE id=?', [password_hash($pw, PASSWORD_DEFAULT),$id]);
            } else {
                query('UPDATE users SET name=?,avatar=COALESCE(?,avatar) WHERE id=?', [field($a, 'name', 50),$file,$id]);
            }
            return [actor('user', $id),$user['avatar']];
        });
    } catch (Throwable $e) {
        removeImage($file);
        throw $e;
    }
    if ($file) {
        removeImage($old);
    }
    return $fresh;
}
