<?php

declare(strict_types=1);

// Run from final-api inside the test container. Never use a live SMTP account.
$localQa = getenv('DB_HOST') === '127.0.0.1' && getenv('SMTP_HOST') === '127.0.0.1'
    && preg_match('/^[a-f0-9]{32}$/D', (string)getenv('WINTER_QA_ID'))
    && preg_match('/^[1-9][0-9]{3,4}$/D', (string)getenv('DB_PORT')) && getenv('DB_USER') && getenv('DB_USER') !== 'root';
$composeQa = getenv('DB_HOST') === 'db' && getenv('SMTP_HOST') === 'mail' && getenv('SMTP_PORT') === '1025';
if (
    PHP_SAPI !== 'cli' || getenv('TEST_DB') !== 'isolated' || getenv('DB_NAME') !== 'winter_test'
    || (!$composeQa && !$localQa) || getenv('SMTP_USER') || getenv('SMTP_PASSWORD')
) {
    throw new RuntimeException('Requires isolated QA and Mailpit.');
}
require_once 'app/common/auth.php';

function verifyQa(bool $condition, string $case): void
{
    if (!$condition) {
        throw new RuntimeException($case);
    }
}
verifyQa(db()->query('SELECT DATABASE()')->fetchColumn() === 'winter_test', 'QA only');

require_once 'app/model/report.php';

date_default_timezone_set('Asia/Ho_Chi_Minh');
$today = new DateTimeImmutable('first day of this month');
$default = report([])['months'];
verifyQa(count($default) === 12 && $default[0] === $today->modify('-11 months')->format('Y-m')
    && $default[11] === $today->format('Y-m'), 'Default period');
echo "PASS default $default[0] .. $default[11]\n";

$cross = row("SELECT DATE_FORMAT(o.created,'%Y-%m') placed, DATE_FORMAT(h.created,'%Y-%m') delivered
    FROM orders o JOIN order_histories h ON h.order_id=o.id AND h.to_status=3
    WHERE o.status=3 AND EXTRACT(YEAR_MONTH FROM h.created)<>EXTRACT(YEAR_MONTH FROM o.created) LIMIT 1");
verifyQa((bool)$cross, 'Expected a cross-month delivery in 04');
$from = new DateTimeImmutable($cross['delivered'] . '-01');
$periods = [
    ['2000-01','2000-01'],
    [$cross['placed'],$cross['placed']],
    [$cross['delivered'],$cross['delivered']],
    [$from->modify('-11 months')->format('Y-m'),$cross['delivered']],
    [$from->modify('-23 months')->format('Y-m'),$cross['delivered']],
];
foreach ($periods as [$first, $last]) {
    $r = report(['from' => $first, 'to' => $last]);
    $orderCount = $total = $completed = $cancelled = 0;
    $i = 0;
    for ($m = new DateTimeImmutable($first . '-01'); $m->format('Y-m') <= $last; $m = $m->modify('+1 month')) {
        $month = $m->format('Y-m');
        $orders = row("SELECT COUNT(*) n, COUNT(IF(status=9,1,NULL)) cancelled FROM orders WHERE DATE_FORMAT(created,'%Y-%m')=?", [$month]);
        $sales = row("SELECT COUNT(*) n, COALESCE(SUM(total_amount),0) amount FROM orders WHERE status=3 AND id IN
            (SELECT order_id FROM order_histories WHERE to_status=3 AND DATE_FORMAT(created,'%Y-%m')=?)", [$month]);
        verifyQa($r['months'][$i] === $month && $r['orders'][$i] === $orders['n'] && $r['revenue'][$i] === (int)$sales['amount'], $month);
        $orderCount += $orders['n'];
        $total += $sales['amount'];
        $completed += $sales['n'];
        $cancelled += $orders['cancelled'];
        $i++;
    }
    $k = $r['kpi'];
    verifyQa(count($r['months']) === $i && $k['placed'] === $orderCount && $k['completed'] === $completed && $k['revenue'] === $total, 'Totals');
    verifyQa($k['average'] === ($completed ? round($total / $completed) : 0), 'Average');
    verifyQa($k['cancel_rate'] === ($orderCount ? round($cancelled * 100 / $orderCount, 2) : 0), 'Rate');
    verifyQa($k['pending'] === row('SELECT COUNT(*) n FROM orders WHERE status=1 OR status=2')['n'], 'Pending');
    $top = query("SELECT p.id,p.name,SUM(d.quantity) sold,SUM(d.quantity*d.price) amount
        FROM products p JOIN order_details d ON d.product_id=p.id
        JOIN orders o ON o.id=d.order_id AND o.status=3 WHERE d.order_id IN
        (SELECT order_id FROM order_histories WHERE to_status=3 AND DATE_FORMAT(created,'%Y-%m') BETWEEN ? AND ?)
        GROUP BY p.id ORDER BY sold DESC,amount DESC,p.id LIMIT 5", [$first,$last])->fetchAll();
    verifyQa($top === $r['top_products'], 'Top 5');
    verifyQa($r['low_stock'] === query('SELECT id,name,quantity FROM products WHERE quantity BETWEEN 0 AND 10 ORDER BY quantity,id')->fetchAll(), 'Stock');
    echo "PASS $first .. $last ($i months) monthly, KPI, top 5, inventory\n";
}
