<?php

declare(strict_types=1);

require_once __DIR__ . '/../app/common/auth.php';
require_once __DIR__ . '/../app/model/accounts.php';
[,$input] = boot('', ['POST']);
registerAccount($input);
ok();
