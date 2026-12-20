<?php

declare(strict_types=1);

require_once __DIR__ . '/../app/common/auth.php';
require_once __DIR__ . '/../app/model/profile.php';
[$method,$a,$who] = boot('user', ['GET','POST']);
if ($method === 'POST') {
    $fresh = updateProfile($who, $a);
    if (($a['action'] ?? '') === 'password') {
        resetSession();
    }
    $_SESSION['user'] = $fresh + ['role' => 'user','login_at' => $who['login_at']];
}
ok(sessionInfo());
