<?php

declare(strict_types=1);

require_once __DIR__ . '/../app/common/auth.php';
require_once __DIR__ . '/../app/model/accounts.php';
[$method,$a] = boot('admin', ['GET','POST']);
if ($method === 'POST') {
    manageUser($a);
    ok();
}
$q = pattern();
$args = [$q,$q];
$where = "FROM users WHERE (name LIKE ? ESCAPE '!' OR email LIKE ? ESCAPE '!')";
if (isset($_GET['status'])) {
    $where .= ' AND status=?';
    $args[] = numberField($_GET, 'status', 0, 2);
}
if (!empty($_GET['reset'])) {
    $where .= ' AND reset_requested=1';
}
ok(listing('id,email,name,avatar,status,created,reset_requested', $where, $args, 'created DESC,id DESC'));
