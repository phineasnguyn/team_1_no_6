<?php

declare(strict_types=1);

require_once __DIR__ . '/../app/common/auth.php';
require_once __DIR__ . '/../app/model/cart.php';
[$method,$a,$who] = boot('user', ['GET','POST']);
if ($method === 'POST') {
    changeCart($who['id'], $a);
}
ok(cartState($who['id']));
