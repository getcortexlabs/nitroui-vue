"""Capture one native workload. For list, open the 1,000-row screen and tap Measure scroll."""
import argparse
import json
import re
import subprocess
import tempfile
import time
from pathlib import Path

parser = argparse.ArgumentParser()
parser.add_argument("platform", choices=["ios", "android"])
parser.add_argument("device")
parser.add_argument("workload", choices=["keyed", "list"])
parser.add_argument("artifacts", type=Path)
parser.add_argument("output", type=Path)
args = parser.parse_args()
ios = args.platform == "ios"
package = "com.example.nitrouivue"
adb = ["adb", "-s", args.device]
sim = ["xcrun", "simctl"]
artifact = args.artifacts / (("demo" if args.workload == "list" else "keyed") + (".app" if ios else ".apk"))
subprocess.run(sim + ["install", args.device, str(artifact)] if ios else adb + ["install", "-r", str(artifact)], check=True)
subprocess.run(sim + ["terminate", args.device, package] if ios else adb + ["shell", "am", "force-stop", package], stderr=subprocess.DEVNULL)
capture = sim + ["spawn", args.device, "log", "stream", "--level", "info", "--style", "compact", "--predicate",
                  'category == "JavaScript" AND eventMessage BEGINSWITH "NITRO_"'] if ios else adb + ["logcat", "-T", "1", "-s", "NitroUI:I"]
args.output.mkdir(parents=True, exist_ok=True)
with tempfile.NamedTemporaryFile() as log:
    reader = subprocess.Popen(capture, stdout=log, stderr=log)
    try:
        time.sleep(.7)
        subprocess.run(sim + ["launch", args.device, package] if ios else adb + ["shell", "am", "start", "-n", package + "/.MainActivity"], check=True)
        deadline = time.monotonic() + 180
        while time.monotonic() < deadline:
            lines = Path(log.name).read_text(errors="replace").splitlines()
            if args.workload == "keyed" and any("NITRO_KEYED_DONE" in line for line in lines): break
            if args.workload == "list" and sum("NITRO_LIST_FRAME [" in line for line in lines) >= 24: break
            time.sleep(.5)
        else:
            raise TimeoutError("Native workload did not finish within 180 seconds")
    finally:
        reader.terminate()
        reader.wait(timeout=10)

def records(marker):
    return [json.loads(line.split(marker + " ", 1)[1]) for line in lines if re.search(marker + r" [\[\{]", line)]

if args.workload == "keyed":
    for name in ("keyed", "layout"):
        samples = records("NITRO_" + name.upper())
        if len(samples) != 30: raise ValueError("Incomplete " + name + " trace")
        (args.output / (name + "-" + args.platform + ".json")).write_text(json.dumps(samples, indent=2) + "\n")
else:
    frame_ms = [delta for chunk in records("NITRO_LIST_FRAME") for delta in chunk]
    if len(frame_ms) != 360: raise ValueError("Incomplete scroll trace")
    result = dict(frameMs=frame_ms, **records("NITRO_LIST_LIVE")[-1])
    (args.output / ("scroll-" + args.platform + ".json")).write_text(json.dumps(result, indent=2) + "\n")
