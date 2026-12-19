<?php

declare(strict_types=1);

require_once __DIR__ . '/../app/common/auth.php';
require_once __DIR__ . '/../app/model/order.php';
[,$a,$who] = boot('user', ['POST']);
try {
    $result = checkout($who, $a);
} catch (ApiException $error) {
    throw $error;
} catch (Throwable $error) {
    error_log('Checkout failed: ' . get_class($error) . ' (' . $error->getCode() . ')');
    throw new ApiException(500, 'Đặt hàng không thành công, vui lòng thử lại.');
}
ok($result);
