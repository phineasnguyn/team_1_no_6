import {spawnSync} from 'node:child_process'
import {existsSync} from 'node:fs'
import {resolve} from 'node:path'
const full=process.argv[2]==='full'
const native=process.env.LOCAL_PHP==='1'
const frontend=resolve('final-frontend')
function run(bin,args,cwd=process.cwd()){
 const r=spawnSync(bin,args,{cwd,stdio:'inherit'})
 if(r.status!==0)throw Error([bin,...args].join(' ')+' failed: '+(r.error||r.status))
}
function php(...args){
 if(native)run('php',args,resolve('final-api'))
 else run('docker',['compose','exec','-T','api','php',...args])
}
const js=(file,...args)=>run(process.execPath,['node_modules/'+file,...args],frontend)
php('vendor/bin/phpcs','--standard=PSR12','-n','--ignore=*/vendor/*,*/announcement.php,*/app/common/api.php,*/app/controller/common.php','--extensions=php','.')
js('eslint/bin/eslint.js','src')
js('prettier/bin/prettier.cjs','--check','src')
js('vitest/vitest.mjs','run')
js('vite/bin/vite.js','build')
if(full){
 if(process.env.TEST_DB!=='isolated')throw Error('Use an isolated test stack, set TEST_DB=isolated')
 run(process.execPath,['tests/api/t2.mjs'])
 js('@playwright/test/cli.js','test')
 if(existsSync('final-api/shop/checkout.php')){
 for(const f of ['accounts','t5','risk'])run(process.execPath,['tests/api/'+f+'.mjs'])
 }
}
