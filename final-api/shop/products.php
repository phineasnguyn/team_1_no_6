<?php

declare(strict_types=1);

require_once __DIR__ . '/../app/common/auth.php';
boot();
ok(catalog(false));
