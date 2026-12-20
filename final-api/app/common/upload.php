<?php

declare(strict_types=1);

const UPLOAD_DIR = __DIR__ . '/../../web/avatar/';
function imageInput(bool $required, bool $preview): ?string
{
    $f = $_FILES['avatar'] ?? null;
    if (!$f || $f['error'] === UPLOAD_ERR_NO_FILE) {
        if ($required) {
            invalid('avatar', 'Hãy chọn avatar.');
        }return null;
    }
    if ($f['error'] !== UPLOAD_ERR_OK || $f['size'] > 2 * 1024 * 1024) {
        invalid('avatar', 'Avatar không vượt quá 2MB.');
    }
    $ext = strtolower(pathinfo($f['name'], PATHINFO_EXTENSION));
    $mime = ['jpg' => 'image/jpeg','jpeg' => 'image/jpeg','png' => 'image/png','gif' => 'image/gif'][$ext] ?? '';
    if (!$mime || mime_content_type($f['tmp_name']) !== $mime || (@getimagesize($f['tmp_name'])['mime'] ?? '') !== $mime) {
        invalid('avatar', 'Avatar phải là ảnh jpg, jpeg, png hoặc gif.');
    }
    if ($preview) {
        return null;
    }
    $name = bin2hex(random_bytes(16)) . '.' . $ext;
    if (!move_uploaded_file($f['tmp_name'], UPLOAD_DIR . $name)) {
        throw new ApiException(500, 'Không thể lưu ảnh.');
    }
    return $name;
}
function removeImage(?string $file): bool
{
    if ($file && preg_match('/^[a-f0-9]{32}\.(png|jpg|jpeg|gif)$/D', $file) && is_file(UPLOAD_DIR . $file)) {
        return unlink(UPLOAD_DIR . $file);
    }
    return true;
}
function preview(array $a): bool
{
    return in_array($a['preview'] ?? false, [true,'1','true'], true);
}

// Validate even when other fields failed. Never persist a file on an invalid form.
function formImage(bool $required, bool $preview, array &$errors): ?string
{
    try {
        return imageInput($required, $preview || $errors !== []);
    } catch (ApiException $e) {
        if (!isset($e->errors['avatar'])) {
            throw $e;
        }
        $errors['avatar'] = $e->errors['avatar'];
        return null;
    }
}
