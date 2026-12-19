<?php

declare(strict_types=1);

require_once __DIR__ . '/accounts.php';

function validatePasswordChange(array $a, string $hash): string
{
    $errors = passwordErrors($a, true);
    $current = is_string($a['current'] ?? null) ? $a['current'] : '';
    if (mb_trim($current) === '') {
        $errors['current'] = 'Hãy nhập mật khẩu hiện tại.';
    } elseif (!matchesPassword($current, $hash)) {
        $errors['current'] = 'Mật khẩu hiện tại không đúng.';
    } elseif (!isset($errors['password']) && $a['password'] === $current) {
        $errors['password'] = 'Mật khẩu mới phải khác mật khẩu hiện tại.';
    }
    if ($errors) {
        throw new ApiException(422, 'Vui lòng kiểm tra các ô đã đánh dấu.', $errors);
    }
    return $a['password'];
}

function updateProfile(array $who, array $a): array
{
    $id = $who['id'];
    $change = ($a['action'] ?? '') === 'password';
    $file = null;
    $name = null;
    if (!$change) {
        $errors = [];
        $name = displayName($a, $errors);
        $file = formImage(false, false, $errors);
        if ($errors) {
            throw new ApiException(422, 'Vui lòng kiểm tra các ô đã đánh dấu.', $errors);
        }
    }
    try {
        [$fresh,$old] = transaction(function () use ($who, $id, $a, $file, $name, $change) {
            $user = row('SELECT id,password,avatar FROM users WHERE id=? AND status=1 AND session_version=? FOR UPDATE', [$id,$who['session_version']]);
            if (!$user) {
                throw new ApiException(401, 'Vui lòng đăng nhập lại.');
            }
            if ($change) {
                $pw = validatePasswordChange($a, $user['password']);
                query('UPDATE users SET password=?,session_version=session_version+1,reset_requested=0,reset_requested_at=NULL WHERE id=?', [password_hash($pw, PASSWORD_DEFAULT),$id]);
            } else {
                query('UPDATE users SET name=?,avatar=COALESCE(?,avatar) WHERE id=?', [$name,$file,$id]);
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
