<?php

declare(strict_types=1);

require_once __DIR__ . '/../app/common/auth.php';
[$method,$a] = boot('admin', ['GET','POST']);
if ($method === 'GET') {
    ok(categoryList());
}
if (($a['action'] ?? '') === 'delete') {
    ok(deleteCategory(positive_integer($a['id'] ?? null, 'id')));
}
try {
    ok(saveCategory($a));
} catch (PDOException $e) {
    if ($e->getCode() === '23000') {
        invalid('name', 'Tên danh mục đã tồn tại.');
    }
    throw $e;
}
