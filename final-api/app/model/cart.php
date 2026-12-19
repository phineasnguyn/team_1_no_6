<?php

declare(strict_types=1);

function lockUser(array $actor): void
{
    if (!row('SELECT id FROM users WHERE id=? AND status=1 AND session_version=? FOR UPDATE', [$actor['id'],$actor['session_version']])) {
        throw new ApiException(403, 'Tài khoản đã thay đổi.');
    }
}
function cartState(int $uid, bool $lock = false): array
{
    $identity = $lock ? 'c.id AS cart_id,' : '';
    $sql = 'SELECT ' . $identity . 'c.product_id,c.quantity,p.avatar,p.name,p.price,p.quantity AS stock,g.visible_flag FROM carts c JOIN products p ON c.product_id=p.id JOIN categories g ON p.category_id=g.id WHERE c.user_id=? ORDER BY c.product_id';
    $items = query($sql . ($lock ? ' FOR UPDATE' : ''), [$uid])->fetchAll();
    $total = 0;
    foreach ($items as $item) {
        $total += $item['price'] * $item['quantity'];
    }
    return ['items' => $items,'total' => $total,'count' => array_sum(array_column($items, 'quantity'))];
}
function changeCart(array $who, array $a): void
{
    $uid = $who['id'];
    $pid = positive_integer($a['product_id'] ?? null, 'product_id');
    $action = $a['action'] ?? '';
    if ($action === 'delete') {
        transaction(function () use ($who, $uid, $pid) {
            lockUser($who);
            query('DELETE FROM carts WHERE user_id=? AND product_id=?', [$uid,$pid]);
        });
        return;
    }
    if (!in_array($action, ['add','set'], true)) {
        throw new ApiException(422, 'Thao tác không hợp lệ.');
    }
    try {
        $qty = positive_integer($a['quantity'] ?? null, 'quantity');
    } catch (ApiException) {
        invalid('quantity', 'Số lượng phải là số nguyên lớn hơn 0.');
    }
    transaction(function () use ($uid, $pid, $action, $qty, $who) {
        lockUser($who);
        $p = row('SELECT p.quantity FROM products p JOIN categories c ON p.category_id=c.id WHERE p.id=? AND c.visible_flag=1 FOR UPDATE', [$pid]);
        if (!$p) {
            throw new ApiException(404, 'Sản phẩm không tồn tại.');
        }
        $cart = row('SELECT quantity FROM carts WHERE user_id=? AND product_id=? FOR UPDATE', [$uid,$pid]);
        if (!$cart && $action === 'set') {
            throw new ApiException(404, 'Chưa có sản phẩm trong giỏ.');
        }
        if ($action === 'add' && (int)$p['quantity'] === 0) {
            invalid('quantity', 'Sản phẩm đã hết hàng.');
        }
        $value = $qty + ($action === 'add' ? ($cart['quantity'] ?? 0) : 0);
        if ($value > $p['quantity']) {
            if ($action === 'set') {
                invalid('quantity', "Chỉ còn {$p['quantity']} sản phẩm.");
            }
            $inCart = $cart['quantity'] ?? 0;
            invalid('quantity', "Chỉ còn {$p['quantity']} sản phẩm, trong giỏ đã có $inCart.");
        }
        if ($cart) {
            query('UPDATE carts SET quantity=? WHERE user_id=? AND product_id=?', [$value,$uid,$pid]);
        } else {
            query('INSERT INTO carts(quantity,user_id,product_id) VALUES(?,?,?)', [$value,$uid,$pid]);
        }
    });
}
