<?php

declare(strict_types=1);

// One serial worker owns the rolling window. Persist before contacting SMTP.
function reserveMail(array &$events, string $email, string $title): bool
{
    if (
        !filter_var($email, FILTER_VALIDATE_EMAIL) || strlen($email) > 100
        || preg_match('/\.(test|invalid|localhost|example)$/iD', $email)
    ) {
        return false;
    }
    $activation = $title === 'Kích hoạt tài khoản';
    $order = '/^(Xác nhận đơn hàng OD\d{8}-\d{4}|Đơn OD\d{8}-\d{4} (đang được giao|đã giao thành công|đã hủy))$/uD';
    if (
        !$activation && $title !== 'Mật khẩu mới của bạn'
        && !preg_match($order, $title)
    ) {
        return false;
    }
    [$local, $domain] = explode('@', strtolower($email), 2);
    if (in_array($domain, ['gmail.com', 'googlemail.com'], true)) {
        $local = str_replace('.', '', explode('+', $local)[0]);
        $domain = 'gmail.com';
    }
    $key = hash('sha256', "$local@$domain");
    $now = time();
    $events = array_values(array_filter($events, fn($e) => $e[0] > $now - 86400));
    $hour = array_filter($events, fn($e) => $e[0] > $now - 3600);
    $same = array_filter($hour, fn($e) => $e[1] === $key);
    $signup = fn($e) => $e[2];
    if (
        count($events) >= 100 || count($hour) >= 30 || count($same) >= 15
        || ($activation && (count(array_filter($hour, $signup)) >= 10
        || count(array_filter($same, $signup)) >= 3 || count(array_filter($events, $signup)) >= 50))
    ) {
        return false;
    }
    $events[] = [$now, $key, $activation];
    return true;
}
