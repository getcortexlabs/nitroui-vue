"""Summarize a directory of physical-device samples exported by the fixture."""
import json
from math import ceil
from pathlib import Path
from statistics import median
import sys

directory = Path(sys.argv[1]) if len(sys.argv) > 1 else Path(__file__).resolve().parents[1] / "results" / "handsets"
for device in ("ios", "android"):
    for engine in ("starlight", "yoga"):
        name = f"{device}-{engine}"
        data = json.loads((directory / f"{name}.json").read_text())
        if not data.get("complete") or len(data["samples"]) != 30:
            raise ValueError(f"Incomplete capture: {name}")
        print(name, "— scroll intervals median/p95 (ms), edit/refresh to last bind median (ms), binds per round, peak live, memory range (MiB)")
        for mode in ("text", "image"):
            mode_samples = [s for s in data["samples"] if s["mode"] == mode]
            for operation in ("scroll", "edit", "refresh"):
                trials = [s for s in mode_samples if s["operation"] == operation]
                if [s["round"] for s in trials] != list(range(1, 6)):
                    raise ValueError(f"Missing trials: {name} {mode} {operation}")
                for trial in trials:
                    if len(trial["intervals"]) != (48 if operation == "scroll" else 8):
                        raise ValueError(f"Incomplete frame window: {name} {mode} {operation}")
                    if (trial["loadedImages"] > 0) != (mode == "image") or not trial["bindings"]:
                        raise ValueError(f"Missing list content: {name} {mode} {operation}")
                frames = sorted(value for t in trials for value in t["intervals"])
                if operation == "scroll":
                    timing = f"{median(frames):.2f}/{frames[ceil(len(frames)*0.95)-1]:.2f}"
                else:
                    timing = f"{median(t['lastBindMs'] for t in trials):.2f}"
                memory = [t[k] / 1024 for t in trials for k in ("memoryBefore", "memoryAfter")]
                binds = [len(t["bindings"]) for t in trials]
                print(f"  {mode:5} {operation:7} {timing:12} {binds}  {max(t['peak'] for t in trials)}  {min(memory):.1f}–{max(memory):.1f}")
