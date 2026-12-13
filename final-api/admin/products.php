<?php

declare(strict_types=1);

require_once __DIR__ . '/../app/common/auth.php';
require_once __DIR__ . '/../app/model/products.php';
[$method,$a] = boot('admin', ['GET','POST']);
if ($method === 'GET') {
    if (isset($_GET['id'])) {
        $p = row('SELECT * FROM products WHERE id=?', [positive_integer($_GET['id'], 'id')]);
        if (!$p) {
            throw new ApiException(404, 'Không tìm thấy sản phẩm.');
        }ok($p);
    }
    ok(catalog(true));
}
productWrite($a);
ok();
