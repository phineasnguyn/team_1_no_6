param(
 [Parameter(Mandatory=$true)]
 [ValidateSet('db','mail','api','web','demo','quick')]
 [string]$Service,
 [string]$DemoOrigin='http://127.0.0.1:4173'
)
$ErrorActionPreference='Stop'
$root=Split-Path -Parent $PSScriptRoot
Set-Location -LiteralPath $root
$tools=Join-Path $env:LOCALAPPDATA 'WinterPrinceTools'
$php=Join-Path $tools 'php-8.6.0-nts-Win32-vs18-x64'
$mysql=Join-Path $tools 'mysql-8.4.13-winx64\mysql-8.4.13-winx64\bin'
$env:Path="$tools;$php;$mysql;"+$env:Path
if ($Service -eq 'db') {
 & "$mysql\mysqld.exe" --no-defaults --bind-address=127.0.0.1 --mysqlx=OFF --port=33306 "--datadir=$tools\data" --default-time-zone=+07:00 --console
 exit $LASTEXITCODE
}
if ($Service -eq 'mail') {
 & "$tools\mailpit-windows-amd64\mailpit.exe" --listen 127.0.0.1:8025 --smtp 127.0.0.1:11025
 exit $LASTEXITCODE
}
if ($Service -eq 'web') {
 Set-Location final-frontend
 node node_modules/vite/bin/vite.js --host 127.0.0.1
 exit $LASTEXITCODE
}
if ($Service -eq 'quick') {
 $env:LOCAL_PHP='1'
 node scripts/check.mjs quick
 exit $LASTEXITCODE
}
$env:DB_HOST='127.0.0.1'
$env:DB_NAME='final_course'
$env:DB_PORT='33306'
$env:DB_USER='winter'
$env:DB_PASSWORD=(Get-Content -LiteralPath .env -Raw | ConvertFrom-StringData).DB_PASSWORD
if (!$env:DB_PASSWORD) { throw 'Missing .env DB_PASSWORD' }
$env:SMTP_HOST='127.0.0.1'
$env:SMTP_PORT='11025'
$env:SMTP_USER=''
$env:SMTP_PASSWORD=''
$env:SMTP_FROM='shop@example.test'
if ($Service -eq 'demo') {
 if (!(Test-Path final-frontend/dist/index.html)) { throw 'Build the frontend first' }
 $env:APP_URL=$DemoOrigin
 php -d display_errors=Off -S 127.0.0.1:4173 scripts/demo.php
} else {
 $env:APP_URL='http://127.0.0.1:5173'
 Set-Location final-api
 php -S 127.0.0.1:8000 router.php
}
exit $LASTEXITCODE
