#!/bin/sh
set -eu
cd /var/www/html
test "$(id -un)" = www-data
test "$DB_HOST:$DB_NAME:$DB_USER" = db:winter_test:winter
started=$(date +%s)
code=0
/usr/local/bin/php batch/delete_inactive_users.php || code=$?
echo "$started $(id -un) $code" >> batch/log/cron-qa.log
exit "$code"
