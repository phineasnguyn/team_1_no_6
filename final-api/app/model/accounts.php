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
function passwordErrors(array $a, bool $change = false): array
{
    $errors = [];
    $pw = is_string($a['password'] ?? null) ? $a['password'] : '';
    $confirm = is_string($a['confirm'] ?? null) ? $a['confirm'] : '';
    if (mb_trim($pw) === '') {
        $errors['password'] = $change ? 'Hãy nhập mật khẩu mới.' : 'Hãy nhập mật khẩu.';
    } elseif (mb_strlen($pw) < 8 || mb_strlen($pw) > 32) {
        $errors['password'] = 'Mật khẩu từ 8 đến 32 ký tự.';
    } elseif (strlen($pw) > 72 || str_contains($pw, chr(0))) {
        $errors['password'] = 'Mật khẩu không được vượt quá 72 byte hoặc chứa ký tự NUL.';
    } elseif (!preg_match('/\p{L}/u', $pw) || !preg_match('/\p{Nd}/u', $pw)) {
        $errors['password'] = 'Mật khẩu phải có cả chữ và số.';
    }
    if (mb_trim($confirm) === '') {
        $errors['confirm'] = $change ? 'Hãy nhập lại mật khẩu mới.' : 'Hãy nhập lại mật khẩu.';
    } elseif ($pw !== $confirm) {
        $errors['confirm'] = 'Mật khẩu nhập lại không khớp.';
    }
    return $errors;
}
function displayName(array $a, array &$errors): string
{
    $name = is_string($a['name'] ?? null) ? mb_trim($a['name']) : '';
    if ($name === '') {
        $errors['name'] = 'Hãy nhập tên hiển thị.';
    } elseif (mb_strlen($name) > 50) {
        $errors['name'] = 'Không nhập quá 50 ký tự.';
    }
    return $name;
}
function registerAccount(array $a): void
{
    $errors = passwordErrors($a);
    $email = is_string($a['email'] ?? null) ? mb_trim($a['email']) : '';
    $name = displayName($a, $errors);
    $existing = null;
    if ($email === '') {
        $errors['email'] = 'Hãy nhập email.';
    } elseif (mb_strlen($email) > 100) {
        $errors['email'] = 'Không nhập quá 100 ký tự.';
    } elseif (!filter_var($email, FILTER_VALIDATE_EMAIL)) {
        $errors['email'] = 'Email không đúng định dạng.';
    } else {
        $existing = row(
            'SELECT id,avatar,(status=0 AND created<NOW()-INTERVAL 1 DAY) AS expired FROM users WHERE email=?',
            [$email]
        );
        if ($existing && !$existing['expired']) {
            $errors['email'] = 'Email đã được đăng ký.';
        }
    }
    $preview = preview($a);
    $file = formImage(false, $preview, $errors);
    if ($errors) {
        throw new ApiException(422, 'Vui lòng kiểm tra các ô đã đánh dấu.', $errors);
    }
    if ($preview) {
        return;
    }
    $pw = $a['password'];
    try {
        $oldAvatar = transaction(function () use ($email, $name, $pw, $existing, $file) {
            $removed = null;
            if ($existing) {
                $deleted = query(
                    'DELETE FROM users WHERE id=? AND status=0 AND created<NOW()-INTERVAL 1 DAY',
                    [$existing['id']]
                );
                // Cleanup may have run first. UNIQUE(email) still arbitrates concurrent registrations.
                if ($deleted->rowCount() === 1) {
                    $removed = $existing['avatar'];
                }
            }
            $token = bin2hex(random_bytes(32));
            query(
                'INSERT INTO users(email,name,password,avatar,activation_token,token_expired) VALUES(?,?,?,?,?,NOW()+INTERVAL 1 DAY)',
                [$email,$name,password_hash($pw, PASSWORD_DEFAULT),$file,$token]
            );
            $base = rtrim(getenv('APP_URL') ?: 'http://127.0.0.1:5173', '/');
            $message = "Xin chào $name,\nBạn vừa đăng ký tài khoản bằng email này.\n"
                . "Bấm vào liên kết sau để kích hoạt trong vòng 24 giờ:\n$base/#/activate?token=$token\n"
                . "Sau 24 giờ, liên kết hết hạn. Tài khoản chưa kích hoạt sẽ bị xóa khi hệ thống dọn dẹp hoặc khi bạn đăng ký lại.\n"
                . "Nếu bạn không đăng ký, hãy bỏ qua email này.";
            requiredMail($email, 'Kích hoạt tài khoản', $message, 'Không gửi được email kích hoạt, vui lòng thử lại sau.');
            return $removed;
        });
    } catch (Throwable $e) {
        removeImage($file);
        if ($e instanceof PDOException && ($e->errorInfo[1] ?? null) === 1062) {
            invalid('email', 'Email đã được đăng ký.');
        }
        throw $e;
    }
    removeImage($oldAvatar);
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
        if ($action === 'reset') {
            if (!$user['reset_requested']) {
                throw new ApiException(409, 'Yêu cầu đã được xử lý hoặc không còn hiệu lực.');
            }
            if ((int)$user['status'] !== 1) {
                throw new ApiException(409, 'Chỉ cấp lại mật khẩu cho tài khoản đang hoạt động.');
            }
            $pool = 'ABCDEFGHJKLMNPQRSTUVWXYZabcdefghijkmnopqrstuvwxyz23456789';
            do {
                $pw = '';
                for ($i = 0; $i < 10; $i++) {
                    $pw .= $pool[random_int(0, strlen($pool) - 1)];
                }
            } while (!preg_match('/[a-z]/', $pw) || !preg_match('/[A-Z]/', $pw) || !preg_match('/[0-9]/', $pw));
            $changed = query(
                'UPDATE users SET password=?,session_version=session_version+1,reset_requested=0,reset_requested_at=NULL
                 WHERE id=? AND status=1 AND reset_requested=1',
                [password_hash($pw, PASSWORD_DEFAULT),$id]
            );
            if ($changed->rowCount() !== 1) {
                throw new ApiException(409, 'Yêu cầu đã được xử lý hoặc không còn hiệu lực.');
            }
            $message = "Xin chào {$user['name']},\nTheo yêu cầu của bạn, quản trị viên đã cấp lại mật khẩu.\n"
                . "Mật khẩu mới: $pw\nHãy đăng nhập và đổi mật khẩu ngay tại màn hình Hồ sơ.\n"
                . 'Nếu bạn không yêu cầu, hãy liên hệ quản trị viên.';
            requiredMail($user['email'], 'Mật khẩu mới của bạn', $message);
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
