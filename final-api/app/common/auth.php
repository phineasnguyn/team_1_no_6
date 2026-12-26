<?php

declare(strict_types=1);

require_once __DIR__ . '/api.php';
require_once __DIR__ . '/db.php';
require_once __DIR__ . '/../controller/common.php';
require_once __DIR__ . '/../model/store.php';

function hashPassword(#[SensitiveParameter] string $password): string
{
    if (str_contains($password, "\0")) {
        throw new ValueError('Password must not contain NUL bytes.');
    }
    return password_hash($password, PASSWORD_ARGON2ID);
}

function matchesPassword(#[SensitiveParameter] string $password, string $hash): bool
{
    if (str_contains($password, "\0") || str_contains($hash, "\0")) {
        return false;
    }
    // Legacy bcrypt only checks the first 72 bytes. Never accept an extra suffix.
    if (strlen($password) > 72 && password_get_info($hash)['algo'] !== PASSWORD_ARGON2ID) {
        return false;
    }
    return password_verify($password, $hash);
}

function invalid(string $key, string $message): never
{
    throw new ApiException(422, $message, [$key => $message]);
}
function field(array $a, string $key, int $max, bool $required = true): string
{
    $s = $a[$key] ?? '';
    if (!is_string($s) || ($required && trim($s) === '') || mb_strlen(trim($s)) > $max) {
        invalid($key, "Vui lòng kiểm tra trường này (tối đa $max ký tự).");
    }
    return trim($s);
}
function numberField(array $a, string $key, int $min, int $max): int
{
    $v = $a[$key] ?? null;
    if ((!is_string($v) && !is_int($v)) || !preg_match('/^\d+$/D', (string)$v) || (int)$v < $min || (int)$v > $max) {
        invalid($key, "Nhập số nguyên từ $min đến $max.");
    }
    return (int)$v;
}
function resetSession(): void
{
    $_SESSION = [];
    session_regenerate_id(true);
    $_SESSION['csrf'] = bin2hex(random_bytes(32));
}
function sessionInfo(): array
{
    return ['actor' => $_SESSION['admin'] ?? $_SESSION['user'] ?? null,'csrf' => $_SESSION['csrf']];
}
function boot(string $required = '', array $methods = ['GET']): array
{
    $origin = getenv('APP_URL') ?: 'http://127.0.0.1:5173';
    api_init(array_unique([$origin,'http://localhost:5173','http://127.0.0.1:5173','http://127.0.0.1:8000','http://127.0.0.1:5174']));
    $method = require_method($methods);
    session_start(['use_strict_mode' => 1,'cookie_httponly' => 1,'cookie_samesite' => 'Lax','cookie_secure' => str_starts_with($origin, 'https://')]);
    $_SESSION['csrf'] ??= bin2hex(random_bytes(32));
    $who = sessionInfo()['actor'];
    if ($who) {
        $fresh = actor($who['role'], $who['id']);
        if (!$fresh || ($fresh['session_version'] ?? 0) !== ($who['session_version'] ?? 0)) {
            resetSession();
            header('X-Session-State: revoked');
            $who = null;
        } else {
              $who = $_SESSION[$who['role']] = $fresh + ['role' => $who['role'],'login_at' => $who['login_at']];
        }
    } elseif ($method === 'GET') {
        // A different tab may already have consumed the revocation.
        header('X-Session-State: guest');
    }
    if ($required !== '' && ($who['role'] ?? null) !== $required) {
        throw new ApiException($who ? 403 : 401, 'Vui lòng đăng nhập đúng quyền.');
    }
    $a = [];
    if ($method !== 'GET') {
        if (!hash_equals($_SESSION['csrf'], $_SERVER['HTTP_X_CSRF_TOKEN'] ?? '')) {
            throw new ApiException(403, 'Phiên đã thay đổi, vui lòng tải lại trang.');
        }
        $a = str_starts_with($_SERVER['CONTENT_TYPE'] ?? '', 'multipart/form-data') ? $_POST : read_json_body();
    }
    return [$method,$a,$who];
}
function ok(mixed $data = null, string $message = 'Thành công'): never
{
    json_response(true, $message, $data);
}
