<?php

declare(strict_types=1);

require_once __DIR__ . '/../app/common/auth.php';
require_once __DIR__ . '/../app/model/order.php';
[,,$who] = boot('user');
ok(transaction(fn()=>isset($_GET['id']) ? detail(positive_integer($_GET['id'], 'id'), $who) : orders($who)));
