<?php

declare(strict_types=1);

require '/var/www/html/app/common/mail.php';
require __DIR__ . '/policy.php';

umask(0077);
$credential = json_decode(file_get_contents('/run/gmail.json'), true, flags: JSON_THROW_ON_ERROR);
$user = $credential['user'];
$password = $credential['password'];
if (!filter_var($user, FILTER_VALIDATE_EMAIL) || !preg_match('/^[a-zA-Z0-9]{16}$/D', $password)) {
    exit(1);
}
$settings = ['HOST' => 'smtp.gmail.com','PORT' => 465,'USER' => $user,'PASSWORD' => $password,'FROM' => $user];
foreach ($settings as $k => $v) {
    putenv("SMTP_$k=$v");
}
$path = '/run/winter/send.sock';
$state = '/state/window.json';
if (file_exists($path)) {
    unlink($path);
}
$server = stream_socket_server("unix://$path");
if (!$server) {
    exit(1);
}
while ($client = @stream_socket_accept($server, -1)) {
    $status = 'blocked';
    try {
        stream_set_timeout($client, 3);
        $line = fgets($client, 131073);
        if (!$line || !str_ends_with($line, "\n")) {
            throw new RuntimeException();
        }
        [$email, $title, $body, $deadline] = json_decode($line, true, flags: JSON_THROW_ON_ERROR);
        if (!is_int($deadline) || $deadline < time() || $deadline > time() + 5 || feof($client)) {
            throw new RuntimeException();
        }
        $events = file_exists($state)
            ? json_decode(file_get_contents($state), true, flags: JSON_THROW_ON_ERROR) : [];
        if (is_string($body) && $body !== '' && reserveMail($events, $email, $title)) {
            $json = json_encode($events, JSON_THROW_ON_ERROR);
            if (file_put_contents("$state.tmp", $json) !== strlen($json) || !rename("$state.tmp", $state)) {
                throw new RuntimeException();
            }
            $status = sendShopMail($email, $title, $body) ? 'accepted' : 'failed';
        }
    } catch (Throwable) {
        $status = 'error';
    }
    error_log("Winter SMTP $status");
    @fwrite($client, $status === 'accepted' ? "OK\n" : "NO\n");
    fclose($client);
}
exit(1);
