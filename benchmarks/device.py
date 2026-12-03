"""Measure process-cold launch, typed label changes and the native display callback cadence."""
import argparse
import io
import json
import re
import subprocess
import tempfile
import time
import xml.etree.ElementTree as ET
from pathlib import Path
from PIL import Image, ImageChops

parser = argparse.ArgumentParser()
parser.add_argument("platform", choices=["ios", "android"])
parser.add_argument("device")
parser.add_argument("artifacts", type=Path)
parser.add_argument("results", type=Path)
parser.add_argument("--idb", default="idb")
parser.add_argument("--companion")
parser.add_argument("--samples", type=int, default=8)
parser.add_argument("--renderers", nargs="+", choices=["vue", "react"], default=["vue", "react"])
args = parser.parse_args()
ios = args.platform == "ios"
package = "com.example.nitrouivue"
sim = ["xcrun", "simctl"]
adb = ["adb", "-s", args.device]
idb = [args.idb] + (["--companion", args.companion] if args.companion else [])
selector = [] if args.companion else ["--udid", args.device]
def ui(action, *params):
    return idb + ["ui", action] + selector + list(map(str, params))
def cmd(command, **kwargs):
    return subprocess.check_output(command, timeout=45, **kwargs)
def screenshot():
    if ios:
        data = cmd(idb + ["screenshot", "-"] + selector)
    else:
        data = cmd(adb + ["exec-out", "screencap", "-p"])
    return Image.open(io.BytesIO(data)).convert("L")
def bounds():
    if ios:
        tree = json.loads(cmd(ui("describe-all", "--json")))
        screen = next(e["frame"] for e in tree if e["type"] == "Application")
        scale = screenshot().width / screen["width"]
        def box(label):
            f = next(e["frame"] for e in tree if label in [e.get("AXLabel"), e.get("AXValue")])
            return tuple(round(scale * v) for v in (f["x"], f["y"], f["x"] + f["width"], f["y"] + f["height"]))
    else:
        cmd(adb + ["shell", "uiautomator", "dump", "/sdcard/nitroui-bench.xml"])
        tree = ET.fromstring(cmd(adb + ["shell", "cat", "/sdcard/nitroui-bench.xml"]))
        scale = 1
        def box(label):
            return list(map(int, re.findall(r"\d+", next(e.get("bounds") for e in tree.iter("node") if e.get("text") == label))))
    field = box("Type here")
    return box("Renderer ready"), (round((field[0]+field[2])/(2*scale)), round((field[1]+field[3])/(2*scale)))
def pixels(a,b):
    return sum(ImageChops.difference(a,b).histogram()[40:])
def measure(command, match):
    started = time.monotonic()
    proc = subprocess.Popen(command, stdout=subprocess.DEVNULL)
    try:
        for _ in range(90):
            if match(screenshot()):
                return round(1000*(time.monotonic()-started),2)
        raise RuntimeError("Target pixels did not appear")
    finally:
        if proc.wait(timeout=15): raise RuntimeError("Device input failed")
launch = sim+["launch",args.device,package] if ios else adb+["shell","am","start","-n",package+"/.MainActivity"]
stop = sim+["terminate",args.device,package] if ios else adb+["shell","am","force-stop",package]
args.results.mkdir(parents=True, exist_ok=True)
for name in args.renderers:
    artifact = args.artifacts / (name + (".app" if ios else ".apk"))
    cmd(sim+["install",args.device,str(artifact)] if ios else adb+["install","-r",str(artifact)])
    subprocess.run(stop, stdout=subprocess.DEVNULL, stderr=subprocess.DEVNULL)
    cmd(launch)
    time.sleep(1.5)
    crop, field = bounds()
    reference = screenshot().crop(crop)
    cold, edits = [], []
    for i in range(args.samples):
        cmd(stop)
        time.sleep(.6)
        if pixels(screenshot().crop(crop),reference) < 100: raise RuntimeError("Home and target look identical")
        cold.append(measure(launch,lambda img: pixels(img.crop(crop), reference)<60))
    cmd(ui("tap",*field) if ios else adb+["shell","input","tap",*map(str,field)])
    time.sleep(.8)
    log = tempfile.TemporaryFile()
    capture = sim+["spawn",args.device,"log","stream","--level","info","--style","compact","--predicate",'category == "JavaScript" AND eventMessage BEGINSWITH "NITRO_"'] if ios else adb+["logcat","-T","1","-s","NitroUI:I"]
    logger = subprocess.Popen(capture,stdout=log,stderr=log)
    try:
        time.sleep(.7)
        for ch in "abcdefgh"[:args.samples]:
            before = screenshot().crop(crop)
            action = ui("text",ch) if ios else adb+["shell","input","text",ch]
            edits.append(measure(action, lambda img: pixels(img.crop(crop),before)>55))
            time.sleep(.15)
        time.sleep(2)
    finally:
        logger.terminate()
        logger.wait(timeout=10)
    log.seek(0)
    output = log.read().decode(errors="replace")
    intervals = [x for s in re.findall(r'NITRO_FRAME (\[[0-9., eE+\-]+\])',output) for x in json.loads(s)]
    native_edits = [float(x) for x in re.findall(r'NITRO_EDIT ([0-9.]+)',output)]
    if len(intervals)!=90: raise RuntimeError("Expected 90 frame intervals, got "+str(len(intervals)))
    if len(native_edits)!=len(edits): raise RuntimeError("Missing native edit timing: " + str(native_edits))
    result = dict(renderer=name,platform=args.platform,coldMs=cold,editMs=edits,nativeEditToFrameMs=native_edits,frameMs=intervals)
    (args.results / (name+"-"+args.platform+".json")).write_text(json.dumps(result,indent=2)+"\n")
    print(name,args.platform,"launch",cold,"edit",edits,"frames",len(intervals),flush=True)
