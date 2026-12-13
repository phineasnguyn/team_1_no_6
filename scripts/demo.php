<?php

declare(strict_types=1);

// Router for a short supervised demo. Bind to loopback and serve a production Vue build.
if (PHP_SAPI !== 'cli-server') {
    http_response_code(404);
    exit;
}
$origin = getenv('APP_URL') ?: '';
if ($origin !== 'http://127.0.0.1:4173' && !preg_match('#^https://[a-z0-9-]+\.trycloudflare\.com$#D', $origin)) {
    http_response_code(503);
    exit;
}
if (
    ($_SERVER['HTTP_HOST'] ?? '') !== substr($origin, strpos($origin, '//') + 2)
    || (isset($_SERVER['HTTP_ORIGIN']) && $_SERVER['HTTP_ORIGIN'] !== $origin)
) {
    http_response_code(403);
    exit;
}
header('X-Content-Type-Options: nosniff');
header('Referrer-Policy: no-referrer');
header("Content-Security-Policy: default-src 'self'; img-src 'self' blob: data:; style-src 'self' 'unsafe-inline'; frame-ancestors 'none'; object-src 'none'; base-uri 'none'");
$path = explode('?', $_SERVER['REQUEST_URI'], 2)[0];
$api = __DIR__ . '/../final-api/';
$dist = __DIR__ . '/../final-frontend/dist';
$file = null;
if (
    preg_match('#^/api/((?:login|session|logout|(?:admin|shop|user)/[a-z_]+)\.php)$#D', $path, $match)
    && is_file($api . $match[1])
) {
    require $api . $match[1];
    exit;
}
if (preg_match('#^/api/(web/(?:avatar|collection)/[a-z0-9]+\.(?:jpg|png|jpeg|gif))$#D', $path, $match)) {
    $file = $api . $match[1];
} elseif ($path === '/') {
    $file = $dist . '/index.html';
} elseif (preg_match('#^/assets/[A-Za-z0-9_-]+\.(?:js|css)$#D', $path)) {
    $file = $dist . $path;
}
if (!$file || !is_file($file)) {
    http_response_code(404);
    exit;
}
$type = match (pathinfo($file, PATHINFO_EXTENSION)) {
    'html' => 'text/html; charset=utf-8',
    'js' => 'text/javascript; charset=utf-8',
    'css' => 'text/css; charset=utf-8',
    'jpeg','jpg' => 'image/jpeg',
    'gif' => 'image/gif',
    'png' => 'image/png'
};
header('Content-Type: ' . $type);
readfile($file);
