<?php

declare(strict_types=1);

require_once __DIR__ . '/../app/common/auth.php';
require_once __DIR__ . '/../app/model/order.php';
[$method,$a,$who] = boot('admin', ['GET','POST']);
if ($method === 'POST') {
    ok(changeOrder($who, $a));
}
ok(transaction(fn()=>isset($_GET['id']) ? detail(positive_integer($_GET['id'], 'id'), $who) : orders($who)));
