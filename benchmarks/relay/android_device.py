"""ADB measurements shared by the Relay Android benchmarks."""
import re
import subprocess
import time
import xml.etree.ElementTree as ET


class Phone:
    def __init__(self, serial, *, measure_android_display=True):
        self.adb = ['adb', '-s', serial]
        self.measure_android_display = measure_android_display

    def shell(self, *args, check=True):
        return subprocess.run(self.adb + ['shell', *map(str, args)], check=check,
                              capture_output=True, text=True, timeout=45).stdout.strip()

    def ui(self, pkg):
        path = '/data/local/tmp/relay-benchmark-ui.xml'
        self.shell('uiautomator', 'dump', path)
        nodes = ET.fromstring(self.shell('cat', path)).iter('node')
        return [(n.get('text') or n.get('content-desc'), list(map(int, re.findall(r'\d+', n.get('bounds')))))
                for n in nodes if n.get('package') == pkg]

    def position(self, nodes, name):
        for label, (left, top, right, bottom) in nodes:
            if label == name:
                return ((left+right)//2, (top+bottom)//2)
        raise RuntimeError(f'Expected visible control: {name}')

    def cold(self, pkg):
        self.shell('am', 'force-stop', pkg)
        if self.shell('pidof', pkg, check=False):
            raise RuntimeError('Process survived force-stop')
        if self.measure_android_display:
            self.shell('input', 'keyevent', 'KEYCODE_HOME')
        else:
            self.shell('input', 'keyevent', 'KEYCODE_WAKEUP')
            self.shell('wm', 'dismiss-keyguard')
        time.sleep(.45)
        timings = {}
        if self.measure_android_display:
            start = self.shell('am', 'start', '-W', '-n', pkg+'/.MainActivity')
            if 'LaunchState: COLD' not in start or 'Status: ok' not in start:
                raise RuntimeError(start)
            timings['android_ttid_ms'] = int(re.search(r'TotalTime: (\d+)', start)[1])
        else:
            self.shell('am', 'start', '-n', pkg+'/.MainActivity')
        deadline = time.monotonic()+8
        while time.monotonic() < deadline:
            pid = self.shell('pidof', pkg, check=False)
            if pid:
                message = self.shell('logcat', '-d', '--pid='+pid, '-s', 'RelayInboxFrame:I', '*:S')
                marker = re.search(r'process_to_inbox_ms=(\d+)', message)
                if marker:
                    return {**timings, 'process_to_inbox_ms': int(marker[1])}
            time.sleep(.10)
        raise RuntimeError(f'No first-chat frame marker observed for {pkg}')

    def scroll(self, pkg, width, height):
        self.cold(pkg)
        self.shell('input','tap',*self.position(self.ui(pkg),'Saturday Hike'))
        time.sleep(1)
        nodes = self.ui(pkg)
        self.position(nodes,'10,000 messages')
        self.position(nodes,'See you Saturday! 🌿')
        # Both SDKs put the gauge beside the chat title. The base Nitro renderer exposes only its image.
        _, y = self.position(nodes,'Saturday Hike')
        self.shell('input','tap',round(width*.92),y)
        measure = self.position(self.ui(pkg),'Measure scrolling')
        self.shell('dumpsys','gfxinfo',pkg,'reset')
        self.shell('input','tap',*measure)
        time.sleep(.15)
        x, top, bottom = round(width*4/9), round(height*7/24), round(height*41/60)
        for _ in range(10):
            self.shell('input','swipe',x,top,x,bottom,230)
            time.sleep(.085)
        time.sleep(2.2)
        gfx = self.shell('dumpsys','gfxinfo',pkg)
        nodes = self.ui(pkg)
        report = next((text for text,_ in nodes if text and text.startswith('p95 ')),None)
        if not report or any(text == 'See you Saturday! 🌿' for text,_ in nodes):
            raise RuntimeError(f'{pkg} failed to traverse the history or finish its frame sample: {report}')
        numbers = re.fullmatch(r'p95 ([\d.]+) ms · peak (\d+) bubbles · (\d+) mounts',report)
        return dict(frames=int(re.search(r'Total frames rendered: (\d+)',gfx)[1]),
                    janky=int(re.search(r'Janky frames: (\d+)',gfx)[1]),
                    native_p95_ms=int(re.search(r'95th percentile: (\d+)ms',gfx)[1]),
                    js_p95_ms=float(numbers[1]),peak_bubbles=int(numbers[2]),bubble_bindings=int(numbers[3]))
