#!/usr/bin/python3 -I
"""Host-installed controller. Never run this script from a downloaded release."""
import hashlib
import json
import os
from pathlib import Path
import re
import shutil
import subprocess
import sys
import tempfile
import time

ROOT = Path('/var/lib/winter-releases')
POLICY = Path('/etc/winter54/cd.json')
NODE = 'node:26.14.0-bookworm-slim@sha256:c54438ba7af5c051f986abcbd084d07111a0c442343f3c27941806a4dddcb57c'
PHP = ('admin', 'app', 'shop', 'user', 'login.php', 'logout.php', 'router.php', 'session.php')
CURRENT = ROOT / 'current.json'
PREVIOUS = ROOT / 'previous.json'


def require(ok):
    if not ok:
        raise ValueError('verification failed')


def run(*cmd, timeout=60, output=subprocess.PIPE):
    result = subprocess.run(cmd, stdin=subprocess.DEVNULL, stdout=output,
                            stderr=subprocess.PIPE, check=True, timeout=timeout)
    return result.stdout.decode().strip() if result.stdout is not None else ''


def authorize(number, dispatch, tip, ci):
    sha = dispatch['head_sha']
    require(re.fullmatch(r'[0-9a-f]{40}', sha) and sha == tip)
    require(str(dispatch['id']) == number and dispatch['run_attempt'] == 1)
    require(dispatch['head_branch'] == 'main' and dispatch['event'] == 'workflow_dispatch')
    require(dispatch['path'] == '.github/workflows/deploy.yml' and dispatch['status'] == 'in_progress')
    mode = dispatch['display_title'].split()[2]
    require(mode in ('check', 'deploy') and dispatch['display_title'] == f'Winter VPS {mode} {sha}')
    require(ci['head_sha'] == sha and ci['head_branch'] == 'main' and ci['event'] == 'push')
    require(ci['status'] == 'completed' and ci['conclusion'] == 'success')
    return sha, mode


def verify(conf, number):
    require(re.fullmatch('[1-9][0-9]{0,14}', number))

    def api(path):
        url = f"https://api.github.com/repos/{conf['repo']}/{path}"
        return json.loads(run('curl', '-fsS', '--max-time', '15', '-H', 'Cache-Control: no-cache', url))

    tip = api('commits/main')['sha']
    ci = api(f'actions/workflows/ci.yml/runs?branch=main&event=push&head_sha={tip}&per_page=1')
    return authorize(number, api('actions/runs/' + number), tip, ci['workflow_runs'][0])


def checkout(conf, sha, work):
    work.chmod(0o711)
    owner = work / 'checkout'
    owner.mkdir()
    shutil.chown(owner, 'wintercd')
    src = owner / 'main'
    git = ['runuser', '-u', 'wintercd', '--', 'git']
    run(*git, 'clone', '-q', '--depth=1', '--no-tags', '--branch', 'main',
        'https://github.com/' + conf['repo'] + '.git', src, timeout=120)
    require(run(*git, '-C', src, 'rev-parse', 'HEAD') == sha)
    for path, digest in conf['pinned'].items():
        require(run(*git, '-C', src, 'rev-parse', 'HEAD:' + path) == digest)
    require(not any(p.is_symlink() for p in src.rglob('*')))
    return src


def overlay(folder):
    return {'services': {
        'api': {'volumes': [f'{folder}/api/{p}:/var/www/html/{p}:ro' for p in PHP]},
        'web': {'volumes': [f'{folder}/dist:/srv/shop:ro']},
    }}


def compose(conf, override=None):
    app = Path(conf['app'])
    cmd = ['docker', 'compose', '--env-file', app / 'private/demo.env', '-p', 'winter54-demo',
           '-f', app / 'release/compose.demo.yaml', '-f', app / 'release/https.yaml']
    return cmd + (['-f', override] if override else [])


def validate(conf, override):
    def config(path):
        return json.loads(run(*compose(conf, path), 'config', '--format', 'json'))

    before, after = config(None), config(override)
    selected = json.loads(override.read_text())['services']
    if selected:
        folder = Path(selected['web']['volumes'][0].split(':')[0]).parent
        require(folder.is_relative_to(ROOT) and overlay(folder)['services'] == selected)
        check_assets(folder / 'dist')
        for path in PHP:
            item = folder / 'api' / path
            require(item.is_file() if path.endswith('.php') else item.is_dir())
    for name, image in conf['images'].items():
        actual = after['services'][name]['image']
        require(run('docker', 'image', 'inspect', actual, '-f', '{{.Id}}') == image)
        require(run('docker', 'inspect', 'winter54-demo-' + name + '-1', '-f', '{{.Image}}') == image)
        volumes = after['services'][name]['volumes']
        for entry in json.loads(override.read_text())['services'].get(name, {}).get('volumes', []):
            source, target, _ = entry.split(':')
            match = next(v for v in volumes if v['target'] == target)
            require(match['type'] == 'bind' and match['read_only'] and match['source'] == source)
            volumes.remove(match)
        volumes.sort(key=lambda v: v['target'])
        before['services'][name]['volumes'].sort(key=lambda v: v['target'])
    require(before == after)


def prepare(conf, src, work, folder):
    print('Building Vue in a resource-limited container', flush=True)
    frontend = work / 'frontend'
    shutil.copytree(src / 'final-frontend', frontend)
    os.chmod(frontend, 0o755)
    for p in frontend.rglob('*'):
        p.chmod(0o755 if p.is_dir() else 0o644)
    shutil.chown(frontend, 'nobody')
    docker = ['docker', 'run', '--rm', '--pull=never', '--memory=768m', '--memory-swap=768m',
              '--cpus=0.8', '--cap-drop=ALL', '--security-opt=no-new-privileges', '--pids-limit=128']
    builder = docker + ['-v', f'{frontend}:/app', '-w', '/app', '--user=65534:65534', '-e', 'HOME=/tmp']
    run(*builder, NODE, 'timeout', '240', 'npm', 'ci', '--ignore-scripts', '--no-audit', '--no-fund', timeout=260)
    run(*builder, '--network=none',
        '-e', 'VITE_DEMO_ORIGIN=' + conf['origin'], '-e', 'VITE_DEMO_EDITORIAL=' + conf['editorial'],
        NODE, 'timeout', '90', 'npm', 'run', 'build', timeout=100)
    dist = frontend / 'dist'
    require(not dist.is_symlink() and (dist / 'index.html').is_file())
    for path in dist.rglob('*'):
        require(not path.is_symlink())
        require(path.is_dir() or (path.is_file() and re.fullmatch(
            r'index\.html|favicon\.ico|assets/[\w.-]+\.(js|css|woff2|png|jpg|svg|webp)', str(path.relative_to(dist)))))
    bundle = ''.join(p.read_text() for p in dist.glob('assets/*.js'))
    check_assets(dist)
    require(conf['origin'] in bundle and conf['editorial'] in bundle)
    folder.mkdir()
    shutil.copytree(dist, folder / 'dist')
    api = folder / 'api'
    api.mkdir()
    for name in PHP:
        item = src / 'final-api' / name
        if item.is_dir():
            shutil.copytree(item, api / name)
        else:
            shutil.copyfile(item, api / name)
    require(all(p.is_dir() or p.suffix == '.php' for p in api.rglob('*')))
    for p in folder.rglob('*'):
        p.chmod(0o755 if p.is_dir() else 0o644)
    run(*docker, '--network=none', '--user=33:33', '-v', f'{api}:/review:ro', '--entrypoint', 'sh',
        conf['images']['api'], '-ec', 'find /review -type f -exec php -l {} +')
    run(*docker, '--network=none', '--user=101:101', '-v', f'{folder}/dist:/srv/shop:ro',
        '--entrypoint', 'sh', conf['images']['web'], '-ec',
        'test -s /srv/shop/index.html && test -s /srv/shop/favicon.ico')
    override = folder / 'override.json'
    override.write_text(json.dumps(overlay(folder)))
    validate(conf, override)
    # Preview the real HTTP server without credentials, host ports or production networks.
    name = 'winter-preview-' + str(os.getpid())
    run('docker', 'network', 'create', '--internal', name)
    try:
        run('docker', 'run', '--rm', '--detach', '--name', name, '--network', name,
            '--cpus=0.3', '--memory=80m', '--pids-limit=50', '--cap-drop=ALL',
            '--security-opt=no-new-privileges', '-v', f'{folder}/dist:/srv/shop:ro',
            '-e', 'DEMO_ORIGIN=' + conf['origin'], '-e', 'NGINX_ENVSUBST_FILTER=^DEMO_ORIGIN$',
            conf['images']['web'])
        for attempt in range(10):
            try:
                index = run('docker', 'exec', name, 'wget', '-qO-', '--header',
                            'Host: ' + conf['origin'][8:], 'http://127.0.0.1:8080/index.html')
                require(index == (folder / 'dist/index.html').read_text().strip())
                break
            except subprocess.CalledProcessError:
                if attempt == 9:
                    raise
                time.sleep(1)
    finally:
        try:
            run('docker', 'stop', '-t', '3', name)
        finally:
            run('docker', 'network', 'rm', name)
    print('Vue, PHP and Compose validation passed', flush=True)
    return override


def check_assets(dist, origin=None):
    index = (dist / 'index.html').read_text()
    refs = re.findall(r'(?:src|href)="(/[^"]+)"', index)
    require(any(p.endswith('.js') for p in refs) and any(p.endswith('.css') for p in refs))
    require(all(re.fullmatch(r'/(?:assets/[\w.-]+|favicon\.ico)', p) and (dist / p[1:]).is_file()
                for p in refs))
    if origin:
        for file in dist.rglob('*'):
            if file.is_file():
                url = origin + '/' + str(file.relative_to(dist))
                received = subprocess.check_output(['curl', '-fsS', '--max-time', '8', url],
                                                   stdin=subprocess.DEVNULL, stderr=subprocess.PIPE)
                require(received == file.read_bytes())


def smoke(conf):
    def get(url, *options):
        return run('curl', '-sS', '--max-time', '8', *options, url)

    require(get(conf['other'], '-f'))
    require('id="app"' in get(conf['origin'], '-f'))
    data = json.loads(get(conf['origin'] + '/api/shop/products.php?per_page=10', '-f'))
    require(data['success'] and data['data']['items'])
    require(json.loads(get(conf['origin'] + '/api/session.php', '-f'))['success'])
    require(get(conf['origin'] + '/api/admin/categories.php', '-o', '/dev/null', '-w', '%{http_code}') == '401')


def idle():
    busy = run('docker', 'exec', 'winter54-demo-api-1', 'sh', '-ec',
               r"""find /tmp -type f -name 'sess_*' -mmin -30 -exec awk '/(admin|user)\|a:/ {print "busy";exit}' {} +""")
    require(not busy)


def avatars():
    return hashlib.sha256(run('docker', 'exec', 'winter54-demo-api-1', 'sh', '-ec',
                              'cd /var/www/html/web/avatar && find . -type f -exec sha256sum {} + | sort').encode()).digest()


def backup(folder):
    snapshot = avatars()
    folder.mkdir(mode=0o700)
    dump = 'export MYSQL_PWD="$MYSQL_ROOT_PASSWORD"; exec mysqldump --single-transaction --quick --skip-lock-tables --no-tablespaces --set-gtid-purged=OFF -uroot winter_demo'
    for name, service, cmd in (
            ('db.sql', 'db', ['sh', '-ec', dump]),
            ('avatars.tar.gz', 'api', ['tar', 'czf', '-', '-C', '/var/www/html', 'web/avatar'])):
        file = folder / name
        with file.open('xb') as stream:
            run('docker', 'exec', 'winter54-demo-' + service + '-1', *cmd, output=stream, timeout=120)
        require(file.stat().st_size > 0)
    run('tar', 'tzf', folder / 'avatars.tar.gz', output=subprocess.DEVNULL)
    require(snapshot == avatars())
    shutil.copyfile(CURRENT, folder / 'before.json')


def atomic(src, dst):
    tmp = dst.with_suffix('.tmp')
    shutil.copyfile(src, tmp)
    tmp.replace(dst)


def apply(conf, file):
    run(*compose(conf, file), 'up', '-d', '--no-deps', '--no-build', '--pull', 'never',
        '--wait', '--wait-timeout', '90', 'api', 'web', timeout=130)
    for attempt in range(6):
        try:
            smoke(conf)
            target = json.loads(file.read_text())['services']
            if target:
                check_assets(Path(target['web']['volumes'][0].split(':')[0]), conf['origin'])
            return
        except Exception:
            if attempt == 5:
                raise
            time.sleep(4)


def switch(conf, override):
    validate(conf, CURRENT)
    validate(conf, override)
    candidate = ROOT / 'pending.json'
    atomic(override, candidate)
    try:
        apply(conf, candidate)
        atomic(CURRENT, PREVIOUS)
        atomic(candidate, CURRENT)
    except BaseException:
        print('Health check failed. Restoring previous application.', flush=True)
        apply(conf, CURRENT)
        raise


def main():
    import fcntl
    os.umask(0o077)
    os.chdir('/')
    os.environ['PATH'] = '/usr/sbin:/usr/bin:/sbin:/bin'
    lock = (ROOT / 'lock').open('a')
    fcntl.flock(lock, fcntl.LOCK_EX | fcntl.LOCK_NB)
    conf = json.loads(POLICY.read_text())
    if sys.argv[1:] == ['rollback']:
        idle()
        backup(ROOT / ('rollback-' + str(time.time_ns())))
        idle()
        switch(conf, PREVIOUS)
        return
    require(len(sys.argv) == 1)
    number = sys.stdin.readline(17).rstrip('\n')
    sha, mode = verify(conf, number)
    print(f'Verified {mode} {sha}', flush=True)
    require(shutil.disk_usage(ROOT).free > 4 * 1024**3)
    require(int(Path('/proc/meminfo').read_text().split('MemAvailable:')[1].split()[0]) > 1250000)
    ticket = ROOT / number
    ticket.mkdir()
    smoke(conf)
    with tempfile.TemporaryDirectory(dir=ROOT) as tmp:
        src = checkout(conf, sha, Path(tmp))
        folder = ticket / sha if mode == 'deploy' else Path(tmp) / sha
        override = prepare(conf, src, Path(tmp), folder)
    if mode == 'deploy':
        print('Checking sessions and taking a backup', flush=True)
        idle()
        backup(ticket / 'backup')
        require(verify(conf, number) == (sha, mode))
        idle()
        switch(conf, override)
    else:
        smoke(conf)
    print(mode + ' passed', flush=True)


if __name__ == '__main__':
    try:
        main()
    except Exception as error:
        import traceback
        print('Stopped:', type(error).__name__, 'at', [f.lineno for f in traceback.extract_tb(error.__traceback__)])
        sys.exit(1)
