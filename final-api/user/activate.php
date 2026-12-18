<?php

declare(strict_types=1);

require_once __DIR__ . '/../app/common/auth.php';
require_once __DIR__ . '/../app/model/accounts.php';
// Unexpected exceptions are logged by api_init. Omit credentials from stack arguments.
ini_set('zend.exception_ignore_args', '1');
boot();
// PHP keeps only the last repeated scalar in $_GET. Reject ambiguous links before use.
$tokenKeys = 0;
foreach (explode('&', $_SERVER['QUERY_STRING'] ?? '') as $part) {
    parse_str($part, $parameter);
    if (array_key_exists('token', $parameter)) {
        $tokenKeys++;
    }
}
activateAccount($tokenKeys === 1 ? ($_GET['token'] ?? null) : null);
ok();
