<?php

declare(strict_types=1);

require_once __DIR__ . '/../common/upload.php';
function productWrite(array $a): ?array
{
    $id = isset($a['id']) ? positive_integer($a['id'], 'id') : 0;
    if ($id && !row('SELECT id FROM products WHERE id=?', [$id])) {
        throw new ApiException(404, 'Không tìm thấy sản phẩm.');
    }
    if (($a['action'] ?? '') === 'delete') {
        $old = transaction(function () use ($id) {
            $current = row('SELECT avatar FROM products WHERE id=? FOR UPDATE', [$id]);
            if (!$current || row('SELECT id FROM order_details WHERE product_id=? LIMIT 1', [$id])) {
                throw new ApiException(409, 'Sản phẩm đã có đơn. Hãy đặt tồn kho về 0 để ngừng bán.');
            }
            query('DELETE FROM products WHERE id=?', [$id]);
            return $current['avatar'];
        });
        removeImage($old);
        return null;
    }
    $errors = [];
    $name = is_string($a['name'] ?? null) ? mb_trim($a['name']) : '';
    $description = is_string($a['description'] ?? null) ? mb_trim($a['description']) : '';
    if ($name === '') {
        $errors['name'] = 'Hãy nhập tên sản phẩm.';
    } elseif (mb_strlen($name) > 100) {
        $errors['name'] = 'Không nhập quá 100 ký tự.';
    } elseif (row('SELECT id FROM products WHERE name=? AND id<>?', [$name,$id])) {
        $errors['name'] = 'Tên sản phẩm đã tồn tại.';
    }
    if ($description === '') {
        $errors['description'] = 'Hãy nhập mô tả.';
    } elseif (mb_strlen($description) > 1000) {
        $errors['description'] = 'Không nhập quá 1000 ký tự.';
    }
    $cat = $a['category_id'] ?? '';
    $category = null;
    if ($cat === '') {
        $errors['category_id'] = 'Hãy chọn danh mục.';
    } else {
        if ((is_int($cat) || is_string($cat)) && preg_match('/^[0-9]+$/D', (string)$cat)) {
            $category = row('SELECT id,name FROM categories WHERE id=?', [$cat]);
        }
        if (!$category) {
            $errors['category_id'] = 'Danh mục không hợp lệ.';
        }
    }
    $sizes = [];
    $originalSizes = [];
    try {
        $sizes = parseSizes(array_key_exists('sizes', $a) ? $a['sizes'] : []);
        // Late cancellations can return units after restocking up to the input limit.
        $originalSizes = $id ? parseSizes($a['original_sizes'] ?? [], 2147483647) : [];
        if ($sizes) {
            $a['quantity'] = array_sum(array_column($sizes, 'quantity'));
        }
    } catch (ApiException $error) {
        $errors['sizes'] = $error->errors['sizes'] ?? $error->getMessage();
    }
    foreach (['quantity' => [0,99999], 'price' => [1000,100000000]] as $key => [$min,$max]) {
        try {
            $a[$key] = numberField($a, $key, $min, $max);
        } catch (ApiException $e) {
            $empty = ($a[$key] ?? '') === '';
            $errors[$key] = $key === 'quantity'
                ? ($empty ? 'Hãy nhập số lượng.' : 'Số lượng phải là số nguyên từ 0 đến 99999.')
                : ($empty ? 'Hãy nhập giá bán.' : 'Giá bán phải là số nguyên từ 1.000 đến 100.000.000 (đồng).');
        }
    }
    // Older clients that omit both fields must not erase temperature data.
    $setTemp = array_key_exists('temp_min', $a) || array_key_exists('temp_max', $a);
    [$tempMin, $tempMax] = productTemperatures($a, $errors);
    $preview = preview($a);
    $original = $id && !$preview ? numberField($a, 'original_quantity', 0, 2147483647) : null;
    $file = formImage(!$id, $preview, $errors);
    if ($errors) {
        throw new ApiException(422, 'Vui lòng kiểm tra các ô đã đánh dấu.', $errors);
    }
    $quantity = $a['quantity'];
    $price = $a['price'];
    if ($preview) {
        return compact('name', 'description', 'quantity', 'price') + [
            'category' => $category['name'],
            'temp_min' => $tempMin,
            'temp_max' => $tempMax,
            'sizes' => $sizes
        ];
    }
    $values = [$name,$category['id'],$description,$quantity,$price,$tempMin,$tempMax];
    try {
        if ($id) {
            $old = transaction(function () use ($id, $values, $original, $file, $setTemp, $originalSizes, $sizes) {
                $now = row('SELECT quantity,avatar,temp_min,temp_max FROM products WHERE id=? FOR UPDATE', [$id]);
                if (!$now || (int)$now['quantity'] !== $original) {
                    throw new ApiException(409, 'Kho đã thay đổi. Tải lại trước khi sửa.');
                }
                saveSizes($id, $sizes, $originalSizes);
                if (!$setTemp) {
                    $values[5] = $now['temp_min'];
                    $values[6] = $now['temp_max'];
                }
                query(
                    'UPDATE products SET name=?,category_id=?,description=?,quantity=?,price=?,temp_min=?,temp_max=?,avatar=?,updated=CURRENT_TIMESTAMP WHERE id=? AND quantity=?',
                    [...$values, $file ?? $now['avatar'], $id, $original]
                );
                return $now['avatar'];
            });
        } else {
            transaction(function () use ($values, $file, $sizes) {
                query(
                    'INSERT INTO products(name,category_id,description,quantity,price,temp_min,temp_max,avatar) VALUES(?,?,?,?,?,?,?,?)',
                    [...$values,$file]
                );
                saveSizes((int)db()->lastInsertId(), $sizes, []);
            });
        }
    } catch (Throwable $e) {
        removeImage($file);
        if ($e instanceof PDOException && ($e->errorInfo[1] ?? null) === 1062) {
            invalid('name', 'Tên sản phẩm đã tồn tại.');
        }
        if ($e instanceof PDOException && ($e->errorInfo[1] ?? null) === 1452) {
            invalid('category_id', 'Danh mục không hợp lệ.');
        }
        throw $e;
    }
    if ($id && $file) {
        removeImage($old);
    }
    return null;
}
