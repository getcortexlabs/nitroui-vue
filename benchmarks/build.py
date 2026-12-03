"""Build both renderer fixtures against the prepared example host and copy their Release artifacts."""
import argparse
import concurrent.futures
import json
import shutil
import subprocess
from pathlib import Path

parser = argparse.ArgumentParser()
parser.add_argument("output", type=Path)
parser.add_argument("--simulator", required=True)
parser.add_argument("--variants", nargs="+", choices=["vue", "react", "keyed", "demo"], default=["vue", "react"])
args = parser.parse_args()
output = args.output.resolve()
output.mkdir(parents=True, exist_ok=True)
root = Path(__file__).resolve().parents[1] / "example"
config = root / "app.json"
original = config.read_bytes()
last_written = original

def build(platform, name):
    if platform == "ios":
        command = ["xcodebuild", "-project", "ios/NitroUI.xcodeproj", "-scheme", "NitroUI",
                   "-configuration", "Release", "-destination", "platform=iOS Simulator,id=" + args.simulator,
                   "-derivedDataPath", ".nitro/build", "ARCHS=arm64", "ONLY_ACTIVE_ARCH=YES", "CODE_SIGNING_ALLOWED=NO", "build"]
        source = root / ".nitro/build/Build/Products/Release-iphonesimulator/NitroUI.app"
        dest = output / (name + ".app")
        cwd = root
    else:
        command = ["./gradlew", ":app:assembleRelease", "-PnitroUIAbis=arm64-v8a", "--max-workers=4", "--console=plain"]
        source = root / "android/app/build/outputs/apk/release/app-release.apk"
        dest = output / (name + ".apk")
        cwd = root / "android"
    with (output / (name + "-" + platform + ".log")).open("w") as log:
        subprocess.run(command, cwd=cwd, stdout=log, stderr=subprocess.STDOUT, check=True)
    if source.is_dir():
        shutil.copytree(source, dest, dirs_exist_ok=True, symlinks=True)
    else:
        shutil.copy2(source, dest)

try:
    paths = {"vue": "bench/vue.ts", "react": "bench/react.tsx", "keyed": "bench/keyed.ts", "demo": "src/main.ts"}
    for name in args.variants:
        if config.read_bytes() != last_written:
            raise RuntimeError("app.json changed during the build. Keeping the external edit.")
        settings = json.loads(original)
        settings.update(entry=paths[name], reactCompiler=name == "react")
        last_written = (json.dumps(settings, indent=2) + "\n").encode()
        config.write_bytes(last_written)
        with concurrent.futures.ThreadPoolExecutor(2) as pool:
            list(pool.map(lambda platform: build(platform, name), ("ios", "android")))
finally:
    if config.read_bytes() == last_written:
        config.write_bytes(original)
