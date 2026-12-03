"""Install or remove the same optional startup observer in all three local Android hosts."""
from argparse import ArgumentParser
from pathlib import Path

HERE = Path(__file__).resolve().parent
ROOT = HERE.parents[1]
MANIFEST = '''<manifest xmlns:android="http://schemas.android.com/apk/res/android">
  <application><provider android:name="relay.benchmark.InboxProbe"
    android:authorities="${applicationId}.relayprobe" android:exported="false" /></application>
</manifest>
'''
parser = ArgumentParser()
parser.add_argument('action', choices=['install', 'remove'])
hosts = [name for name in ['chat', 'chat-nitro-react', 'chat-react-native']
         if (ROOT / 'examples' / name / 'package.json').exists()]
parser.add_argument('--apps', choices=hosts, nargs='+', default=hosts)
args = parser.parse_args()
for app in args.apps:
    host = ROOT / 'examples' / app / 'android/app/src'
    if not host.exists():
        raise SystemExit(f'Prepare {app} first')
    for relative, content in [('java/relay/benchmark/InboxProbe.java', (HERE/'InboxProbe.java').read_text()), ('AndroidManifest.xml', MANIFEST)]:
        path = host / 'release' / relative
        if path.exists() and path.read_text() != content:
            raise SystemExit(f'Refusing to overwrite unrelated source in {path}')
        if args.action == 'remove':
            path.unlink(missing_ok=True)
        else:
            path.parent.mkdir(parents=True, exist_ok=True)
            path.write_text(content)
