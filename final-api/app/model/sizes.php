<?php

declare(strict_types=1);

function sizeCode(mixed $raw): string
{
    if (!is_string($raw) || ($raw !== '' && !preg_match('/^(?:XXS|XS|S|M|L|XL|XXL|3XL|4XL|[1-5][0-9])$/D', $raw))) {
        invalid('size_code', 'Cỡ không hợp lệ. Dùng cỡ XXS đến 4XL hoặc số 10 đến 59.');
    }
    return $raw;
}

function parseSizes(mixed $input, int $limit = 99999): array
{
    if (is_string($input)) {
        $input = json_decode($input, false, 8);
    }
    if (!is_array($input) || !array_is_list($input) || count($input) > 50) {
        invalid('sizes', 'Cần danh sách tối đa 50 cỡ.');
    }
    $rows = [];
    $sum = 0;
    foreach ($input as $item) {
        $item = (array)$item;
        $code = sizeCode($item['size_code'] ?? '');
        $qty = $item['quantity'] ?? null;
        if ($code === '' || isset($rows[$code])) {
            invalid('sizes', 'Không bỏ trống hoặc lặp lại cỡ.');
        }
        if (!is_int($qty) || $qty < 0 || $qty > $limit || ($sum += $qty) > $limit) {
            invalid('sizes', "Số lượng mỗi cỡ và tổng tồn phải là số nguyên từ 0 đến $limit.");
        }
        $rows[$code] = ['size_code' => $code, 'quantity' => $qty];
    }
    ksort($rows, SORT_STRING);
    return array_values($rows);
}

function saveSizes(int $pid, array $desired, array $original): void
{
    // The caller locks products first. Compare individual counts even if the sum is unchanged.
    $current = query(
        'SELECT size_code,quantity FROM product_sizes WHERE product_id=? ORDER BY size_code FOR UPDATE',
        [$pid]
    )->fetchAll();
    if ($current !== $original) {
        throw new ApiException(409, 'Kho từng cỡ đã thay đổi. Tải lại trước khi sửa.');
    }
    if ($desired === $current) {
        return;
    }
    $removed = array_diff(array_column($current, 'size_code') ?: [''], array_column($desired, 'size_code') ?: ['']);
    if ($removed) {
        // First snapshot read after the parent lock. Concurrent cancellations may still need this stock.
        $refs = query(
            'SELECT size_code FROM carts WHERE product_id=?
             UNION SELECT d.size_code FROM order_details d JOIN orders o ON o.id=d.order_id
             WHERE d.product_id=? AND o.status IN (1,2)',
            [$pid, $pid]
        )->fetchAll(PDO::FETCH_COLUMN);
        if (array_intersect($removed, $refs)) {
            throw new ApiException(409, 'Không thể bỏ cỡ hoặc đổi loại kho khi còn giỏ hàng hoặc đơn đang xử lý.');
        }
    }
    query('DELETE FROM product_sizes WHERE product_id=?', [$pid]);
    foreach ($desired as $size) {
        query(
            'INSERT INTO product_sizes(product_id,size_code,quantity) VALUES(?,?,?)',
            [$pid, $size['size_code'], $size['quantity']]
        );
    }
}
