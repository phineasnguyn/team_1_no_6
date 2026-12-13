<?php

declare(strict_types=1);

require_once __DIR__ . '/../common/upload.php';
function productWrite(array $a): void
{
    $id = !empty($a['id']) ? positive_integer($a['id'], 'id') : 0;
    $old = $id ? row('SELECT id,avatar FROM products WHERE id=?', [$id]) : null;
    if ($id && !$old) {
        throw new ApiException(404, 'Không tìm thấy sản phẩm.');
    }
    if (($a['action'] ?? '') === 'delete') {
        if (!$id || row('SELECT id FROM order_details WHERE product_id=? LIMIT 1', [$id])) {
            throw new ApiException(409, 'Sản phẩm đã có đơn. Hãy đặt tồn kho về 0 để ngừng bán.');
        }
        query('DELETE FROM products WHERE id=?', [$id]);
        removeImage($old['avatar']);
        return;
    }
    $name = field($a, 'name', 100);
    $cat = positive_integer($a['category_id'] ?? null, 'category_id');
    if (!row('SELECT id FROM categories WHERE id=?', [$cat])) {
        invalid('category_id', 'Danh mục không hợp lệ.');
    }
    if (row('SELECT id FROM products WHERE name=? AND id<>?', [$name,$id])) {
        invalid('name', 'Tên sản phẩm đã tồn tại.');
    }
    $values = [$name,$cat,field($a, 'description', 1000),numberField($a, 'quantity', 0, 99999),numberField($a, 'price', 1000, 100000000)];
    $file = imageInput(!$id, preview($a));
    if (preview($a)) {
        return;
    }
    $values[] = $file ?? $old['avatar'];
    try {
        if ($id) {
            $values[] = $id;
            $values[] = numberField($a, 'original_quantity', 0, 2147483647);
            transaction(function () use ($id, $values) {
                $now = row('SELECT quantity FROM products WHERE id=? FOR UPDATE', [$id]);
                if (!$now || (int)$now['quantity'] !== $values[7]) {
                    throw new ApiException(409, 'Kho đã thay đổi. Tải lại trước khi sửa.');
                }
                query('UPDATE products SET name=?,category_id=?,description=?,quantity=?,price=?,avatar=? WHERE id=? AND quantity=?', $values);
            });
        } else {
            query('INSERT INTO products(name,category_id,description,quantity,price,avatar) VALUES(?,?,?,?,?,?)', $values);
        }
    } catch (Throwable $e) {
        removeImage($file);
        if ($e->getCode() === '23000') {
            throw new ApiException(409, 'Tên trùng hoặc danh mục đã thay đổi.');
        }throw $e;
    }
    if ($file) {
        removeImage($old['avatar'] ?? null);
    }
}
