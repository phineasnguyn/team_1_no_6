import test from 'node:test';
import assert from 'node:assert/strict';
import { spawnSync } from 'node:child_process';

test('Public SMTP refuses arbitrary subjects, header injection and bulk delivery', () => {
  const php = spawnSync('php', ['-r', String.raw`
require 'deploy/demo/smtp/policy.php';
$db = [];
function verify($condition) { if (!$condition) exit(1); }
$a='person@example.org';
$t='Kích hoạt tài khoản';
verify(!reserveMail($db,$a,'other'));
verify(!reserveMail($db,$a,$t."\r\nCc: injected"));
verify(!reserveMail($db,"a@example.org\nb@example.org",$t));
verify(!reserveMail($db,'x@example.test',$t));
for ($i=0; $i<3; $i++) verify(reserveMail($db,'person+'.$i.'@gmail.com',$t));
verify(!reserveMail($db,'p.er.son@googlemail.com',$t));
for ($i=0; $i<7; $i++) verify(reserveMail($db,$i.$a,$t));
verify(!reserveMail($db,$a,$t));
verify(reserveMail($db,$a,'Mật khẩu mới của bạn'));
verify(reserveMail($db,$a,'Đơn OD20261227-1234 đã hủy'));
verify(reserveMail($db,$a,'Xác nhận đơn hàng OD20261227-1234'));
$db=[];
$r='Mật khẩu mới của bạn';
for ($i=0;$i<15;$i++) verify(reserveMail($db,$a,$r));
verify(!reserveMail($db,$a,$r));
for ($i=0;$i<15;$i++) verify(reserveMail($db,$i.$a,$r));
verify(!reserveMail($db,'next'.$a,$r));
foreach ($db as &$event) $event[0]-=3600;
unset($event);
verify(reserveMail($db,$a,$r));
$db=array_fill(0,100,[time()-4000,'hash',false]);
verify(!reserveMail($db,$a,$r));
$db=array_fill(0,50,[time()-4000,'hash',true]);
verify(!reserveMail($db,$a,$t));
verify(reserveMail($db,$a,$r));
$db=array_fill(0,100,[time()-86400,'hash',false]);
verify(reserveMail($db,$a,$r));
`], { encoding: 'utf8' });
  assert.equal(php.status, 0, php.stderr);
});
