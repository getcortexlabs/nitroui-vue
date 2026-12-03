"""Join the bundle audit with the ARM64 artifacts actually installed on each target."""
import hashlib
import json
import sys
import zipfile
from pathlib import Path

audit, artifacts, output = map(Path, sys.argv[1:])
results = json.loads(audit.read_text())
for row in results:
    name = row["renderer"]
    if row["platform"] == "ios":
        app = artifacts / (name + ".app")
        row["packagedBytes"] = sum(path.stat().st_size for path in app.rglob("*") if path.is_file() and not path.is_symlink())
        hbc = (app / "main.hbc").read_bytes()
    else:
        apk = artifacts / (name + ".apk")
        row["packagedBytes"] = apk.stat().st_size
        with zipfile.ZipFile(apk) as archive:
            hbc = archive.read("assets/main.js")
    if hbc[:8] != bytes.fromhex("c61fbc03c103191f"):
        raise RuntimeError("The packaged entry is not Hermes bytecode")
    row["actualMainHbcBytes"] = len(hbc)
    row["actualMainHbcSha256"] = hashlib.sha256(hbc).hexdigest()
output.write_text(json.dumps(results, indent=2) + "\n")
