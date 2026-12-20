<?php

declare(strict_types=1);

use PHPMailer\PHPMailer\PHPMailer;

require_once __DIR__ . '/../../vendor/autoload.php';

function sendShopMail(string $address, string $title, string $body): bool
{
    try {
        $mail = new PHPMailer(true);
        $mail->isSMTP();
        $mail->Host = getenv('SMTP_HOST') ?: 'mail';
        $mail->Port = (int)(getenv('SMTP_PORT') ?: 1025);
        $mail->Timeout = 8;
        $mail->CharSet = 'UTF-8';
        if (getenv('SMTP_USER')) {
            $mail->SMTPAuth = true;
            $mail->Username = getenv('SMTP_USER');
            $mail->Password = getenv('SMTP_PASSWORD');
            $mail->SMTPSecure = $mail->Port === 465 ? PHPMailer::ENCRYPTION_SMTPS : PHPMailer::ENCRYPTION_STARTTLS;
        }
        $mail->setFrom(getenv('SMTP_FROM') ?: 'shop@example.test', 'The Winter Prince');
        $mail->addAddress($address);
        $mail->Subject = '[Mini Shop] ' . $title;
        $mail->Body = $body;
        return $mail->send();
    } catch (Throwable $e) {
        error_log('SMTP delivery failed for Mini Shop.');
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
