<?php

declare(strict_types=1);

require_once __DIR__ . '/cart.php';
require_once __DIR__ . '/../common/mail.php';
function recordEvent(int $id, ?int $from, int $to, array $actor, string $note): void
{
    query('INSERT INTO order_histories(order_id,from_status,to_status,actor_type,actor_id,note) VALUES(?,?,?,?,?,?)', [$id,$from,$to,$actor['role'] === 'admin' ? 2 : 1,$actor['id'],$note]);
}
function shippingData(array $a): array
{
    $phone = field($a, 'phone', 11);
    if (!preg_match('/^0[0-9]{9,10}$/D', $phone)) {
        invalid('phone', 'Số điện thoại phải có 10–11 chữ số và bắt đầu bằng 0.');
    }
    return [field($a, 'receiver_name', 50),$phone,field($a, 'address', 250),field($a, 'note', 500, false)];
}
function checkout(array $actor, array $a): array
{
    $uid = $actor['id'];
    $address = shippingData($a);
    $preview = ($a['preview'] ?? false) === true;
    $order = transaction(function () use ($actor, $uid, $address, $preview, $a) {
        lockUser($actor);
        $cart = cartState($uid, true);
        if (!$cart['items']) {
            throw new ApiException(409, 'Giỏ hàng đang trống.');
        }
        $version = hash('sha256', json_encode([$cart,$address], JSON_THROW_ON_ERROR));
        $lines = [];
        foreach ($cart['items'] as $it) {
            $qty = $it['quantity'];
            if (!$it['visible_flag']) {
                throw new ApiException(409, 'Danh mục đã ẩn. Vui lòng cập nhật giỏ hàng.');
            }
            if ($qty > $it['stock'] || (!$preview && query('UPDATE products SET quantity=quantity-? WHERE id=? AND quantity>=?', [$qty,$it['product_id'],$qty])->rowCount() !== 1)) {
                throw new ApiException(409, "{$it['name']} chỉ còn {$it['stock']} sản phẩm.");
            }
            $lines[] = "{$it['name']}: {$it['price']} × $qty = " . ($it['price'] * $qty) . ' đ';
        }
        if (!$preview && ($a['version'] ?? null) !== $version) {
            throw new ApiException(409, 'Giỏ hàng hoặc giá đã thay đổi. Hãy kiểm tra lại.');
        }
        if ($preview) {
            return $cart + ['version' => $version];
        }
        for ($try = 0; $try < 10; $try++) {
            $code = 'OD' . date('Ymd') . '-' . sprintf('%04d', random_int(0, 9999));
            try {
                    query('INSERT INTO orders(order_code,user_id,receiver_name,phone,address,note,total_amount) VALUES(?,?,?,?,?,?,?)', [$code,$uid,...$address,$cart['total']]);
                break;
            } catch (PDOException $e) {
                if (($e->errorInfo[1] ?? 0) !== 1062 || $try === 9) {
                          throw $e;
                }
            }
        }
        $id = (int)db()->lastInsertId();
        foreach ($cart['items'] as $it) {
            query('INSERT INTO order_details(order_id,product_id,product_name,price,quantity) VALUES(?,?,?,?,?)', [$id,$it['product_id'],$it['name'],$it['price'],$it['quantity']]);
        }
        recordEvent($id, null, 1, $actor, 'Mới đặt');
        query('DELETE FROM carts WHERE user_id=?', [$uid]);
        return ['id' => $id,'order_code' => $code,'total' => $cart['total'],'lines' => $lines];
    });
    if (!$preview) {
        $body = "Xin chào {$actor['name']},\nĐơn {$order['order_code']} · " . date('Y-m-d H:i') . "\n" . implode("\n", $order['lines']) . "\nTổng cộng: {$order['total']} đ\nGiao tới: $address[0] – $address[1] – $address[2]";
        $order['mail_sent'] = sendShopMail($actor['email'], 'Xác nhận đơn hàng ' . $order['order_code'], $body);
    }
    return $order;
}
function detail(int $id, array $actor, bool $lock = false): array
{
    $admin = $actor['role'] === 'admin';
    $order = row('SELECT o.*,u.name,u.email FROM orders o JOIN users u ON o.user_id=u.id WHERE o.id=?' . ($admin ? '' : ' AND o.user_id=?') . ($lock ? ' FOR UPDATE OF o' : ''), $admin ? [$id] : [$id,$actor['id']]);
    if (!$order) {
        throw new ApiException(404, 'Đơn hàng không tồn tại.');
    }
    $order['items'] = query('SELECT d.*,p.quantity AS stock FROM order_details d JOIN products p ON d.product_id=p.id WHERE d.order_id=? ORDER BY d.product_id', [$id])->fetchAll();
    $name = $admin ? 'COALESCE(a.login_id,u.email) AS actor' : "IF(h.actor_type=1,'Bạn','Cửa hàng') AS actor";
    $order['history'] = query("SELECT h.from_status,h.to_status,h.note,h.created,$name FROM order_histories h LEFT JOIN admins a ON h.actor_type=2 AND h.actor_id=a.id LEFT JOIN users u ON h.actor_type=1 AND h.actor_id=u.id WHERE h.order_id=? ORDER BY h.created,h.id", [$id])->fetchAll();
    return $order;
}
function changeOrder(array $actor, array $a): array
{
    $id = positive_integer($a['id'] ?? null, 'id');
    $admin = $actor['role'] === 'admin';
    $cancel = !$admin || ($a['action'] ?? '') === 'cancel';
    if (!$cancel && ($a['action'] ?? '') !== 'next') {
        invalid('action', 'Thao tác không hợp lệ.');
    }
    $from = $admin ? numberField($a, 'status', 1, 2) : 1;
    $to = $cancel ? 9 : $from + 1;
    $note = field($a, $cancel ? 'cancel_reason' : 'note', 255, $cancel);
    if (!$admin && !in_array($note, ['Đặt nhầm','Muốn đổi sản phẩm','Muốn đổi địa chỉ','Tìm được giá tốt hơn'], true) && $note !== 'Khác') {
        invalid('cancel_reason', 'Vui lòng chọn lý do hợp lệ.');
    }
    if (!$admin && $note === 'Khác') {
        $note = field($a, 'reason_detail', 255);
    }
    $order = transaction(function () use ($id, $actor, $admin, $cancel, $from, $to, $note) {
        if (!$admin) {
            lockUser($actor);
        }
        $order = detail($id, $actor, true);
        $sql = 'UPDATE orders SET status=?,cancel_reason=?,cancelled_by=? WHERE id=? AND status=?';
        $args = [$to,$cancel ? $note : null,$cancel ? ($admin ? 2 : 1) : null,$id,$from];
        if (!$admin) {
            $sql .= ' AND user_id=?';
            $args[] = $actor['id'];
        }
        if (query($sql, $args)->rowCount() !== 1) {
            throw new ApiException(
                409,
                $admin ? 'Trạng thái đã thay đổi. Hãy tải lại đơn.' : 'Đơn hàng đã được cửa hàng xử lý, không thể hủy.'
            );
        }
        if ($cancel) {
            foreach ($order['items'] as $it) {
                query('UPDATE products SET quantity=quantity+? WHERE id=?', [$it['quantity'],$it['product_id']]);
            }
        }
        recordEvent($id, $from, $to, $actor, $note);
        return $order;
    });
    $label = [2 => 'đang được giao',3 => 'đã giao thành công',9 => 'đã hủy'][$to];
    $title = "Đơn {$order['order_code']} $label";
    return ['mail_sent' => sendShopMail($order['email'], $title, $title . "\n" . $note),'status' => $to];
}
function orders(array $who): array
{
    $admin = $who['role'] === 'admin';
    $params = [];
    $where = 'FROM orders o JOIN users u ON u.id=o.user_id WHERE 1=1';
    if (!$admin) {
        $where .= ' AND o.user_id=?';
        $params[] = $who['id'];
    }
    $status = $_GET['status'] ?? ($admin ? 'open' : 'all');
    if ($status === 'open' && $admin) {
        $where .= ' AND o.status IN(1,2)';
    } elseif ($status !== 'all') {
        if (!is_string($status) || !preg_match('/^[1239](,[1239]){0,3}$/D', $status)) {
            invalid('status', 'Trạng thái không hợp lệ.');
        }
        $states = explode(',', $status);
        $where .= ' AND o.status IN (' . implode(',', array_fill(0, count($states), '?')) . ')';
        array_push($params, ...$states);
    }
    if ($admin) {
        $where .= " AND (o.order_code LIKE ? ESCAPE '!' OR u.name LIKE ? ESCAPE '!' OR u.email LIKE ? ESCAPE '!' OR o.receiver_name LIKE ? ESCAPE '!' OR o.phone LIKE ? ESCAPE '!')";
        array_push($params, ...array_fill(0, 5, pattern()));
        foreach (['from' => 'từ', 'to' => 'đến'] as $key => $label) {
            $date = $_GET[$key] ?? '';
            if ($date === '') {
                continue;
            }
            if (
                !is_string($date) || !preg_match('/^([0-9]{4})-([0-9]{2})-([0-9]{2})$/D', $date, $parts)
                || !checkdate((int)$parts[2], (int)$parts[3], (int)$parts[1])
            ) {
                invalid($key, "Ngày đặt $label không hợp lệ.");
            }
            $where .= $key === 'from' ? ' AND o.created>=?' : ' AND o.created<=?';
            $params[] = $date . ($key === 'from' ? ' 00:00:00' : ' 23:59:59');
        }
        if (isset($_GET['from'], $_GET['to']) && $_GET['to'] !== '' && $_GET['from'] > $_GET['to']) {
            invalid('from', 'Ngày đặt từ phải trước hoặc bằng ngày đặt đến.');
        }
    }
    $total = query("SELECT COALESCE(SUM(IF(o.status=9,0,o.total_amount)),0) $where", $params)->fetchColumn();
    return listing('o.*,u.name,u.email,(SELECT SUM(quantity) FROM order_details WHERE order_id=o.id) AS units', $where, $params, $admin ? 'o.created,o.id' : 'o.created DESC,o.id DESC') + ['amount' => $total];
}
