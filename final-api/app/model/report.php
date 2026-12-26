<?php

declare(strict_types=1);

require_once __DIR__ . '/variantStock.php';

function report(array $q): array
{
    $today = new DateTimeImmutable('first day of this month');
    if (!isset($q['from']) && !isset($q['to'])) {
        $q = ['from' => $today->modify('-11 months')->format('Y-m'),'to' => $today->format('Y-m')];
    }
    foreach (['from','to'] as $key) {
        if (!is_string($q[$key] ?? null) || !preg_match('/^[1-9][0-9]{3}-(0[1-9]|1[0-2])$/D', $q[$key])) {
            invalid($key, 'Hãy chọn tháng.');
        }
    }
    $start = new DateTimeImmutable($q['from'] . '-01');
    $last = new DateTimeImmutable($q['to'] . '-01');
    if ($start > $last) {
        invalid('from', 'Từ tháng phải trước hoặc bằng đến tháng.');
    }
    if ($last >= $start->modify('+24 months')) {
        invalid('to', 'Chỉ xem tối đa 24 tháng.');
    }
    $range = [$start->format('Y-m-d'),$last->modify('+1 month')->format('Y-m-d')];
    $amounts = [];
    for ($m = $start; $m <= $last; $m = $m->modify('+1 month')) {
        $amounts[$m->format('Y-m')] = 0;
    }
    $counts = $amounts;
    $completed = 0;
    $cancelled = 0;
    $done = ' FROM orders o JOIN order_histories h ON h.order_id=o.id AND h.to_status=3 WHERE o.status=3 AND h.created>=? AND h.created<?';
    foreach (query("SELECT DATE_FORMAT(h.created,'%Y-%m') AS ym,SUM(o.total_amount) AS amount,COUNT(*) AS n $done GROUP BY ym", $range) as $r) {
        $amounts[$r['ym']] = (int)$r['amount'];
        $completed += (int)$r['n'];
    }
    foreach (query("SELECT DATE_FORMAT(created,'%Y-%m') AS ym,COUNT(*) AS n,SUM(status=9) AS cancelled FROM orders WHERE created>=? AND created<? GROUP BY ym", $range) as $r) {
        $counts[$r['ym']] = (int)$r['n'];
        $cancelled += (int)$r['cancelled'];
    }
    $total = array_sum($amounts);
    $placed = array_sum($counts);
    $kpi = ['revenue' => $total,'placed' => $placed,'completed' => $completed,'cancel_rate' => $placed ? round($cancelled * 100 / $placed, 2) : 0,'average' => $completed ? round($total / $completed) : 0,'pending' => (int)query('SELECT COUNT(*) FROM orders WHERE status IN (1,2)')->fetchColumn()];
    $top = query("SELECT p.id,p.name,SUM(d.quantity) AS sold,SUM(d.price*d.quantity) AS amount FROM order_details d JOIN products p ON p.id=d.product_id JOIN (SELECT o.id $done) done ON done.id=d.order_id GROUP BY p.id,p.name ORDER BY sold DESC,amount DESC,p.id LIMIT 5", $range)->fetchAll();
    $low = query('SELECT id,name,quantity FROM products WHERE quantity<=10 ORDER BY quantity,id')->fetchAll();
    return ['months' => array_keys($counts),'revenue' => array_values($amounts),'orders' => array_values($counts),'kpi' => $kpi,'top_products' => $top,'low_stock' => $low,'size_breakdown' => sizeBreakdown($range)];
}
