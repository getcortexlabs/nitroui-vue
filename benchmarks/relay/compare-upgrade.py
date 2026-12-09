"""Compare two Vue Release APKs and the installed official NitroUI React version of Relay."""
import argparse
import hashlib
import itertools
import json
from pathlib import Path
import re
import subprocess
from android_device import Phone

VUE = 'com.getcortexlabs.papo'
REACT = 'com.getcortexlabs.relaynitro'


def main():
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument('serial')
    parser.add_argument('before', type=Path)
    parser.add_argument('after', type=Path)
    parser.add_argument('output', type=Path)
    parser.add_argument('--vue-only', action='store_true', help='Alternate just the two Vue APKs and time their first chat frame.')
    args = parser.parse_args()
    if args.output.exists():
        parser.error('Choose a new output file for this run.')
    phone = Phone(args.serial, measure_android_display=not args.vue_only)
    versions = {'Vue before': args.before, 'Vue after': args.after}
    width, height = map(int, re.findall(r'(\d+)x(\d+)', phone.shell('wm', 'size'))[-1])
    hashes = {label: hashlib.sha256(apk.read_bytes()).hexdigest() for label, apk in versions.items()}
    orders = itertools.permutations([*versions, 'NitroUI React'])
    samples, scroll_blocks = 3, (1, 3, 5)
    if args.vue_only:
        orders = [list(versions), list(reversed(versions))] * 2
        samples, scroll_blocks = 2, (2, 4)
    else:
        react_path = phone.shell('pm', 'path', REACT).splitlines()[0].removeprefix('package:')
        hashes['NitroUI React'] = phone.shell('sha256sum', react_path).split()[0]
    result = dict(model=phone.shell('getprop', 'ro.product.marketname') or phone.shell('getprop', 'ro.product.model'),
                  android=phone.shell('getprop', 'ro.build.version.release'), screen_px=[width, height],
                  refresh_hz=float(re.search(r'renderFrameRate ([\d.]+)', phone.shell('dumpsys', 'display'))[1]),
                  apk_sha256=hashes, cold=[], scroll=[], discarded=[])

    def save():
        args.output.write_text(json.dumps(result, indent=2) + '\n')

    def measure(block, label, metric, fn):
        for attempt in range(3):
            try:
                return fn()
            except (RuntimeError, subprocess.TimeoutExpired) as error:
                result['discarded'].append(dict(block=block, app=label, metric=metric, reason=str(error)))
                save()
                if args.vue_only:
                    return None
                if attempt == 2:
                    raise

    def install(path):
        subprocess.run(phone.adb + ['install', '-r', str(path)], check=True, capture_output=True)

    try:
        for block, order in enumerate(orders, 1):
            for label in order:
                pkg = VUE if label in versions else REACT
                if label in versions:
                    install(versions[label])
                measure(block, label, 'warmup', lambda: phone.cold(pkg))
                for _ in range(samples):
                    sample = measure(block, label, 'cold', lambda: phone.cold(pkg))
                    if sample is not None:
                        result['cold'].append(dict(block=block, app=label, **sample))
                if block in scroll_blocks:
                    sample = measure(block, label, 'scroll', lambda: phone.scroll(pkg, width, height))
                    if sample is not None:
                        result['scroll'].append(dict(block=block, app=label, **sample))
                save()
                print(block, label, flush=True)
    finally:
        install(args.after)


if __name__ == '__main__':
    main()
