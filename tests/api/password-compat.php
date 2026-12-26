<?php

declare(strict_types=1);

// Run from final-api, or pipe to php inside the API container. No database or SMTP.
require_once 'app/common/auth.php';

function checkPasswordCase(bool $ok, string $name): void
{
    if (!$ok) {
        throw new RuntimeException($name);
    }
}

$legacy = str_repeat('ế', 23) . '123';
$bcrypt = password_hash($legacy, PASSWORD_BCRYPT);
checkPasswordCase(strlen($legacy) === 72 && matchesPassword($legacy, $bcrypt), 'Legacy 72 bytes');
checkPasswordCase(!matchesPassword($legacy . 'a', $bcrypt), 'Legacy suffix');
checkPasswordCase(!matchesPassword($legacy . "\0", $bcrypt), 'Legacy NUL');

$prefix = str_repeat('🧣', 30) . '𐐀';
$long = $prefix . '𝟙';
$hash = hashPassword($long);
checkPasswordCase(mb_strlen($long) === 32 && strlen($long) === 128, 'Unicode boundary');
checkPasswordCase(password_get_info($hash)['algoName'] === 'argon2id', 'New algorithm');
checkPasswordCase(matchesPassword($long, $hash), 'Complete password');
checkPasswordCase(!matchesPassword($prefix . '𝟚', $hash), 'Distinct final character');
checkPasswordCase(!matchesPassword($long . "\0", $hash), 'Invalid NUL');
echo "PASS legacy bcrypt and full Unicode password verification\n";
