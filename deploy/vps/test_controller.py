import json
from pathlib import Path
from tempfile import TemporaryDirectory
import unittest
from unittest.mock import patch
import controller as cd


class ControllerTest(unittest.TestCase):
    def setUp(self):
        self.sha = 'a' * 40
        self.run_info = dict(id=123, head_sha=self.sha, head_branch='main', status='in_progress',
                             run_attempt=1, event='workflow_dispatch', path='.github/workflows/deploy.yml',
                             display_title='Winter VPS check ' + self.sha)
        self.ci = dict(head_sha=self.sha, head_branch='main', event='push',
                       status='completed', conclusion='success')

    def test_manual(self):
        for mode in ('check', 'deploy'):
            request = dict(self.run_info, display_title=f'Winter VPS {mode} {self.sha}')
            self.assertEqual(cd.authorize('123', request, self.sha, self.ci), (self.sha, mode))

    def test_bad_request(self):
        for field, value in dict(head_branch='test', id=234, head_sha='b' * 40, run_attempt=2,
                                 event='push', path='other', status='completed',
                                 display_title='Winter VPS reset ' + self.sha).items():
            with self.subTest(field), self.assertRaises(ValueError):
                cd.authorize('123', {**self.run_info, field: value}, self.sha, self.ci)

    def test_reject_ci(self):
        for field, value in dict(head_sha='b' * 40, head_branch='test', status='in_progress',
                                 conclusion='failure', event='pull_request').items():
            with self.subTest(field), self.assertRaises(ValueError):
                cd.authorize('123', self.run_info, self.sha, {**self.ci, field: value})

    def test_missing_assets(self):
        with TemporaryDirectory() as tmp:
            root = Path(tmp)
            (root / 'index.html').write_text('<script src="/assets/app.js"></script><link href="/assets/a.css">')
            with self.assertRaises(ValueError):
                cd.check_assets(root)
            (root / 'assets').mkdir()
            (root / 'assets/app.js').write_text('app')
            (root / 'assets/a.css').write_text('css')
            cd.check_assets(root)

    def test_only_readonly_web_api(self):
        services = cd.overlay('/candidate')['services']
        self.assertEqual(set(services), {'web', 'api'})
        self.assertNotIn('avatar', json.dumps(services))
        for spec in services.values():
            self.assertTrue(all(v.endswith(':ro') for v in spec['volumes']))

    def test_switch_and_recovery(self):
        with TemporaryDirectory() as tmp, patch.object(cd, 'validate'), patch.object(cd, 'apply') as apply:
            root = Path(tmp)
            current, previous, new = (root / p for p in ['live', 'last', 'candidate'])
            with patch.multiple(cd, ROOT=root, CURRENT=current, PREVIOUS=previous):
                current.write_text('A')
                previous.write_text('Z')
                new.write_text('B')
                apply.side_effect = [ValueError(), None]
                with self.assertRaises(ValueError):
                    cd.switch({}, new)
                self.assertEqual(apply.call_args.args[1], current)
                self.assertEqual((current.read_text(), previous.read_text()), ('A', 'Z'))
                apply.side_effect = None
                cd.switch({}, new)
                self.assertEqual((current.read_text(), previous.read_text()), ('B', 'A'))
                cd.switch({}, previous)
                self.assertEqual((current.read_text(), previous.read_text()), ('A', 'B'))
