"""Exercise the built add-on on a locally supplied official Linux server, offline."""
import argparse
import json
import shutil
import subprocess
import tempfile
import threading
from pathlib import Path
from zipfile import ZipFile

HERE = Path(__file__).resolve().parent
OUT = HERE.parents[1] / "build"


def install(server, world):
    package, = (OUT / "campaign").glob("*.mcaddon")
    with ZipFile(package) as release:
        for kind in ("behavior", "resource"):
            folder = server / (kind + "_packs") / "fi"
            with release.open(f"forgottenisland_{kind}_pack.mcpack") as data, ZipFile(data) as pack:
                pack.extractall(folder)
            header = json.loads((folder / "manifest.json").read_text())["header"]
            link = {"pack_id": header["uuid"], "version": header["version"]}
            (world / f"world_{kind}_packs.json").write_text(json.dumps([link]))
    (server / "server.properties").write_text(
        "level-name=qa\nonline-mode=false\nallow-cheats=true\nenable-lan-visibility=false\n"
        "content-log-file-enabled=true\ncontent-log-console-output-enabled=true\n"
        "view-distance=5\ntick-distance=4\npause-when-empty-seconds=0\n")
    main = server / "behavior_packs/fi/scripts/main.js"
    with main.open("a") as entry:
        entry.write('import "./qa.js";\n')
    return main.with_name("qa.js")


def simulation(world, script):
    # Enable the GameTest API in this disposable world only. Fail closed if the
    # little-endian level.dat layout changes. Never edit a supplied world.
    level = world / "level.dat"
    data = level.read_bytes()
    flags = b"\x01\x15\x00experiments_ever_used\x00\x01\x1e\x00saved_with_toggled_experiments\x00"
    if data.count(flags + b"\0") != 1 or int.from_bytes(data[4:8], "little") != len(data) - 8:
        raise RuntimeError("Unexpected Bedrock experiment flags or level header")
    enabled = flags.replace(b"used\x00", b"used\x01")[:-1] + b"\x01\x01\x08\x00gametest\x01"
    data = data.replace(flags, enabled)
    level.write_bytes(data[:4] + (len(data)-8).to_bytes(4, "little") + data[8:])
    manifest = script.parent.parent / "manifest.json"
    pack = json.loads(manifest.read_text())
    pack["dependencies"].append({"module_name": "@minecraft/server-gametest", "version": "1.0.0-beta"})
    manifest.write_text(json.dumps(pack))


def run(server, image, script, case):
    shutil.copyfile(HERE / (case + ".js"), script)
    log = OUT / (case + ".log")
    done = threading.Event()
    cmd = ["docker", "run", "--rm", "--platform", "linux/amd64", "-i", "--network", "none",
           "-v", f"{server}:/server", "-w", "/server", "-e", "LD_LIBRARY_PATH=.", image, "./bedrock_server"]
    with subprocess.Popen(cmd, stdin=subprocess.PIPE, stdout=subprocess.PIPE, stderr=subprocess.STDOUT, text=True) as proc:
        def record():
            with log.open("w") as output:
                for line in proc.stdout:
                    print(line, end="", file=output, flush=True)
                    if "FI_QA" in line or " ERROR]" in line:
                        print(line.rstrip(), flush=True)
                    if "FI_QA_END" in line:
                        done.set()
                done.set()
        reader = threading.Thread(target=record, daemon=True)
        reader.start()
        done.wait(135)
        if proc.poll() is None:
            proc.stdin.write("stop\n")
            proc.stdin.flush()
        proc.wait(timeout=40)
        reader.join()
        text = log.read_text()
        if proc.returncode or "FI_QA_END" not in text or "FI_QA_FAIL" in text or " ERROR]" in text:
            raise RuntimeError(f"Bedrock {case} failed, see {log}")


def main():
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument("zip", type=Path, help="Official Linux Bedrock Dedicated Server ZIP")
    parser.add_argument("--image", default="fi-bedrock-qa:24.04")
    args = parser.parse_args()
    with tempfile.TemporaryDirectory(dir=OUT) as work:
        server = Path(work)
        with ZipFile(args.zip) as archive:
            archive.extractall(server)
        (server / "bedrock_server").chmod(0o755)
        world = server / "worlds/qa"
        world.mkdir(parents=True)
        script = install(server, world)
        run(server, args.image, script, "stable")
        run(server, args.image, script, "restart")
        simulation(world, script)
        run(server, args.image, script, "adventure")


if __name__ == "__main__":
    main()
