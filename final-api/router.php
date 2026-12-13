<?php

declare(strict_types=1);

// Local PHP server only. Never expose the starter example, dependencies or logs.
$path = parse_url($_SERVER['REQUEST_URI'], PHP_URL_PATH);
if (preg_match('#^/(?:login|logout|session|(?:shop|user|admin)/[a-z_]+)\.php$#D', $path) && is_file(__DIR__ . $path)) {
    require __DIR__ . $path;
    return true;
}
if (preg_match('#^/web/(avatar|collection)/[a-z0-9]+\.(jpg|jpeg|png|gif)$#D', $path)) {
    return false;
}
http_response_code(404);
