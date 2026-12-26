<?php

declare(strict_types=1);

// The caller holds the product lock, which also serializes changes to its size list.
function lockedAvailability(int $pid, string $size, int $total): int
{
    $rows = query(
        'SELECT size_code,quantity FROM product_sizes WHERE product_id=? ORDER BY size_code FOR UPDATE',
        [$pid]
    )->fetchAll();
    if (!$rows && $size === '') {
        return $total;
    }
    foreach ($rows as $row) {
        if ($row['size_code'] === $size) {
            return $row['quantity'];
        }
    }
    invalid('size_code', 'Vui lòng chọn đúng cỡ sản phẩm.');
}

// Checkout and cancellation own the transaction, so both writes roll back together.
function adjustInventory(int $pid, string $size, int $delta): void
{
    $p = row('SELECT quantity FROM products WHERE id=? FOR UPDATE', [$pid]);
    if (!$p) {
        throw new ApiException(409, 'Sản phẩm không còn tồn tại.');
    }
    try {
        $available = lockedAvailability($pid, $size, $p['quantity']);
    } catch (ApiException) {
        throw new ApiException(409, 'Cỡ sản phẩm đã thay đổi. Hãy kiểm tra lại.');
    }
    if ($available + $delta < 0 || $p['quantity'] + $delta < 0) {
        throw new ApiException(409, 'Tồn kho đã thay đổi. Hãy kiểm tra lại.');
    }
    if ($size !== '') {
        query(
            'UPDATE product_sizes SET quantity=quantity+? WHERE product_id=? AND size_code=?',
            [$delta,$pid,$size]
        );
    }
    query('UPDATE products SET quantity=quantity+? WHERE id=?', [$delta,$pid]);
}

function sizeBreakdown(array $range): array
{
    return query(
        "WITH sales AS (
            SELECT d.product_id,d.size_code,SUM(d.quantity) sold,SUM(d.quantity*d.price) amount
            FROM order_details d JOIN orders o ON o.id=d.order_id
            JOIN order_histories h ON h.order_id=o.id AND h.to_status=3
            WHERE o.status=3 AND h.created>=? AND h.created<? AND d.size_code<>''
            GROUP BY d.product_id,d.size_code
        ), codes AS (
            SELECT product_id,size_code FROM product_sizes
            UNION SELECT product_id,size_code FROM sales
        )
        SELECT c.product_id,p.name,c.size_code,COALESCE(s.quantity,0) stock,
               COALESCE(a.sold,0) sold,COALESCE(a.amount,0) amount
        FROM codes c JOIN products p ON p.id=c.product_id
        LEFT JOIN product_sizes s ON s.product_id=c.product_id AND s.size_code=c.size_code
        LEFT JOIN sales a ON a.product_id=c.product_id AND a.size_code=c.size_code
        ORDER BY p.name,c.size_code",
        $range
    )->fetchAll();
}
