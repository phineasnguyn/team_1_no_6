<?php

declare(strict_types=1);

function sendShopMail(string $address, string $title, string $body): bool
{
    try {
        if (str_ends_with(strtolower($address), '.test')) {
            require_once __DIR__ . '/../../vendor/autoload.php';
            // Synthetic shop accounts must never leave the internal demo.
            $mail = new PHPMailer\PHPMailer\PHPMailer(true);
            $mail->isSMTP();
            $mail->Host = 'mail';
            $mail->Port = 1025;
            $mail->Timeout = 5;
            $mail->CharSet = 'UTF-8';
            $mail->setFrom('shop@example.test', 'The Winter Prince');
            $mail->addAddress($address);
            $mail->Subject = '[Mini Shop] ' . $title;
            $mail->Body = $body;
            return $mail->send();
        }
        if ($title === 'Kích hoạt tài khoản') {
            // Do not email arbitrary text from unauthenticated display names.
            $start = strrpos($body, "\nBạn vừa đăng ký tài khoản bằng email này.\n");
            if ($start === false) {
                return false;
            }
            $body = "Xin chào," . substr($body, $start);
        }
        $line = json_encode([$address, $title, $body, time() + 5], JSON_THROW_ON_ERROR | JSON_UNESCAPED_UNICODE) . "\n";
        $socket = @stream_socket_client('unix:///run/winter/send.sock', $errno, $reason, 2);
        if (!$socket) {
            return false;
        }
        try {
            stream_set_timeout($socket, 22);
            return @fwrite($socket, $line) === strlen($line) && fgets($socket, 8) === "OK\n";
        } finally {
            fclose($socket);
        }
    } catch (Throwable) {
        return false;
    }
}

function requiredMail(
    string $email,
    string $title,
    string $body,
    string $failure = 'Không gửi được email, vui lòng thử lại.'
): void {
    if (!sendShopMail($email, $title, $body)) {
        throw new ApiException(503, $failure);
    }
}
