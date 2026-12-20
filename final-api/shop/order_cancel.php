<?php

declare(strict_types=1);

require_once __DIR__ . '/../app/common/auth.php';
require_once __DIR__ . '/../app/model/order.php';
[,$a,$who] = boot('user', ['POST']);
ok(changeOrder($who, $a));
