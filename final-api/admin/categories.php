<?php

declare(strict_types=1);

require_once __DIR__ . '/../app/common/auth.php';
[$method,$a] = boot('admin', ['GET','POST']);
if ($method === 'GET') {
    if (isset($_GET['id'])) {
        $category = row('SELECT * FROM categories WHERE id=?', [positive_integer($_GET['id'], 'id')]);
        if (!$category) {
            throw new ApiException(404, 'Danh mục không tồn tại.');
        }
        ok($category);
    }
    ok(categoryList());
}
if (($a['action'] ?? '') === 'delete') {
    ok(deleteCategory(positive_integer($a['id'] ?? null, 'id')));
}
$id = isset($a['id']) ? positive_integer($a['id'], 'id') : 0;
$name = is_string($a['name'] ?? null) ? mb_trim($a['name']) : '';
$sort = $a['sort_order'] ?? '';
$errors = [];
if ($name === '') {
    $errors['name'] = 'Hãy nhập tên danh mục.';
} elseif (mb_strlen($name) > 50) {
    $errors['name'] = 'Không nhập quá 50 ký tự.';
} elseif (categoryNameExists($name, $id)) {
    $errors['name'] = 'Tên danh mục đã tồn tại.';
}
if ($sort === '' || (is_string($sort) && mb_trim($sort) === '')) {
    $errors['sort_order'] = 'Hãy nhập thứ tự hiển thị.';
} elseif (
    (!is_int($sort) && !(is_string($sort) && ctype_digit($sort)))
    || (int)$sort < 0 || (int)$sort > 999
) {
    $errors['sort_order'] = 'Thứ tự phải là số nguyên từ 0 đến 999.';
}
if ($errors) {
    throw new ApiException(422, 'Vui lòng kiểm tra các ô đã đánh dấu.', $errors);
}
$visible = numberField($id ? $a : $a + ['visible_flag' => 0], 'visible_flag', 0, 1);
if (($a['preview'] ?? false) === true) {
    ok(['preview' => true, 'name' => $name, 'sort_order' => (int)$sort, 'visible_flag' => $visible]);
}
try {
    ok(saveCategory($name, (int)$sort, $visible, $id));
} catch (PDOException $e) {
    // A second form may insert the same name after the lookup.
    if (($e->errorInfo[1] ?? null) === 1062) {
        invalid('name', 'Tên danh mục đã tồn tại.');
    }
    throw $e;
}
