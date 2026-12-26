<?php

declare(strict_types=1);

require_once __DIR__ . '/../app/common/auth.php';
require_once __DIR__ . '/../app/model/products.php';
[$method,$a] = boot('admin', ['GET','POST']);
if ($method === 'GET') {
    if (isset($_GET['id'])) {
        $p = row('SELECT ' . productColumns() . ' FROM products p WHERE p.id=?', [positive_integer($_GET['id'], 'id')]);
        if (!$p) {
            throw new ApiException(404, 'Không tìm thấy sản phẩm.');
        }
        ok(productView($p));
    }
    ok(catalog(true));
}
ok(productWrite($a));
