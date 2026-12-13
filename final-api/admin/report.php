<?php

declare(strict_types=1);

require_once __DIR__ . '/../app/common/auth.php';
require_once __DIR__ . '/../app/model/report.php';
boot('admin');
ok(transaction(fn()=>report($_GET)));
