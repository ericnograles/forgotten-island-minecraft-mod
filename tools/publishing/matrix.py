"""Shared release contract for local builds, GitHub Actions, and store uploads (Python 3.11+)."""
import hashlib
import json
from pathlib import Path
import re
import tomllib
from zipfile import ZipFile

if __package__:
    from .resources import expected_resources
else:
    from resources import expected_resources

ROOT = Path(__file__).resolve().parents[2]
MATRIX = json.loads((ROOT / "targets.json").read_text())
VERSION = MATRIX["version"]
TARGETS = {row["id"]: row for row in MATRIX["targets"] if row["release"] is True}
RESOURCES = ROOT / "src/main/resources"
OUTPUT = ROOT / "build/distributions" / VERSION


def validate():
    if not re.fullmatch(r"\d+\.\d+\.\d+(?:-[A-Za-z0-9.]+)?", VERSION):
        raise ValueError("Invalid mod version")
    rows = MATRIX["targets"]
    if not TARGETS or len(rows) != len({row["id"] for row in rows}):
        raise ValueError("Need release targets and unique IDs")
    for row in rows:
        loader, mc = row["loader"], row["minecraft"]
        if (loader not in ("forge", "fabric", "neoforge") or row["id"] != f"{loader}-{mc}"
                or not re.fullmatch(r"\d+(\.\d+)+", mc) or type(row["release"]) is not bool
                or not re.fullmatch(r"[0-9.]+(-[a-z]+)?", row["loaderVersion"])
                or type(row["java"]) is not int or row["java"] < 17):
            raise ValueError(f"Invalid target {row}")
        if loader == "fabric" and not re.fullmatch(r"\d+\.\d+\.\d+\+" + re.escape(mc), row.get("apiVersion", "")):
            raise ValueError(f"Pin Fabric API for {mc}")
        if row["release"] and not isinstance(row.get("pack"), int):
            raise ValueError(f"No resource format for {row['id']}")


validate()


def filename(row):
    return f"forgotten-island-{row['id']}-{VERSION}.jar"


def jar_path(row):
    directory = {"forge": ROOT / "build", "fabric": ROOT / "fabric/build",
                 "neoforge": ROOT / "neoforge/build" / row["id"]}[row["loader"]]
    return directory / "libs" / filename(row)


def sha(path):
    return hashlib.sha256(path.read_bytes()).hexdigest()


def check_metadata(metadata, row):
    if row["loader"] == "fabric":
        expected = {"id": "forgottenisland", "version": VERSION, "environment": "*",
                    "depends": {"fabricloader": ">=" + row["loaderVersion"], "fabric-api": ">=" + row["apiVersion"],
                                "minecraft": row["minecraft"], "java": f">={row['java']}"},
                    "entrypoints": {"main": ["com.forgottenisland.ForgottenIsland"],
                                    "client": ["com.forgottenisland.client.FabricClient"]},
                    "mixins": ["forgottenisland.mixins.json"], "accessWidener": "forgottenisland.accesswidener"}
        if any(metadata.get(k) != v for k, v in expected.items()):
            raise ValueError("Wrong Fabric entry points or dependencies")
        return
    mods = metadata.get("mods", [])
    if len(mods) != 1 or mods[0].get("modId") != "forgottenisland" or mods[0].get("version") != VERSION:
        raise ValueError("Packaged mod ID/version does not match the release tag")
    loader = row["loader"]
    neo = loader == "neoforge"
    deps = metadata.get("dependencies", {}).get("forgottenisland", [])
    expected = {"minecraft": f"[{row['minecraft']}]",
                loader: f"[{row['loaderVersion']},{'' if neo else '48'})"}
    if (metadata.get("modLoader") != "javafml" or metadata.get("loaderVersion") != ("[4,)" if neo else "[47,)")
            or len(deps) != 2 or {d["modId"] for d in deps} != set(expected)):
        raise ValueError("Wrong loader or dependencies")
    for dep in deps:
        required = dep.get("type") == "required" if neo else dep.get("mandatory") is True
        if not required or dep.get("versionRange") != expected[dep["modId"]] or dep.get("side") != "BOTH":
            raise ValueError("Wrong dependency range or side")


def check_fabric(jar, members):
    config = json.loads(jar.read("forgottenisland.mixins.json"))
    reference = json.loads((ROOT / "fabric/src/main/resources/forgottenisland.mixins.json").read_text())
    refmap = config.pop("refmap", None)
    if config != reference or refmap not in members:
        raise ValueError("Missing or incorrect Fabric mixin configuration")
    mappings = json.loads(jar.read(refmap))["mappings"]
    for name in config["mixins"] + config["client"]:
        key = config["package"].replace(".", "/") + "/" + name
        if not mappings.get(key) or key + ".class" not in members:
            raise ValueError(f"Missing remapped Fabric hook {name}")
    if (jar.read("forgottenisland.accesswidener").splitlines()[0].split()[-1] != b"intermediary"
            or "com/forgottenisland/client/FabricClient.class" not in members):
        raise ValueError("Missing remapped Fabric bindings")


def inspect_jar(path, row):
    """Fail closed on mixed loaders, stale resources, partial ports or accidental test presets."""
    if row != TARGETS.get(row["id"]) or path.name != filename(row):
        raise ValueError(f"Unexpected release artifact {path.name}")
    descriptors = {"forge": "META-INF/mods.toml", "neoforge": "META-INF/neoforge.mods.toml",
                   "fabric": "fabric.mod.json"}
    descriptor = descriptors[row["loader"]]
    namespaces = {"forge": b"net/minecraftforge/", "neoforge": b"net/neoforged/", "fabric": b"net/fabricmc/"}
    forbidden = [namespace for loader, namespace in namespaces.items() if loader != row["loader"]]
    with ZipFile(path) as jar:
        members = set(jar.namelist())
        if len(members) != len(jar.namelist()) or jar.testzip():
            raise ValueError("Corrupt or duplicate JAR entries")
        if members.intersection(descriptors.values()) != {descriptor}:
            raise ValueError("Unexpected loader descriptor")
        if row["loader"] == "fabric":
            check_metadata(json.loads(jar.read(descriptor)), row)
            check_fabric(jar, members)
        else:
            check_metadata(tomllib.loads(jar.read(descriptor).decode()), row)
        if any("/worldgen/world_preset/" in name or "ClientSmoke" in name for name in members):
            raise ValueError("Test preset in player JAR")
        for java in (ROOT / "src/main/java").rglob("*.java"):
            name = java.relative_to(ROOT / "src/main/java").with_suffix(".class").as_posix()
            if name not in members:
                raise ValueError(f"Missing gameplay class {name}")
        for name in ("network/IslandNetwork", "arsenal/CrystalArmorItem", "arsenal/CrystalArmorProtection"):
            if f"com/forgottenisland/{name}.class" not in members:
                raise ValueError(f"Missing platform binding {name}")
        for name in members:
            if name.endswith(".class"):
                data = jar.read(name)
                if data[:4] != b"\xca\xfe\xba\xbe" or int.from_bytes(data[6:8], "big") != row["java"] + 44:
                    raise ValueError(f"Wrong Java version in {name}")
                if any(namespace in data for namespace in forbidden):
                    raise ValueError(f"Wrong loader reference in {name}")
        for name, expected in expected_resources(row):
            if name not in members:
                raise ValueError(f"Missing resource {name}")
            actual = jar.read(name)
            if actual != expected:
                raise ValueError(f"Resource mismatch in {name}")
        if "dataPack" in row:
            items = {Path(n).stem for n in members if n.startswith("assets/forgottenisland/items/") and n.endswith(".json")}
            models = {p.stem for p in (RESOURCES / "assets/forgottenisland/models/item").glob("*.json")}
            if items != models:
                raise ValueError("Incomplete modern item declarations")
    return sha(path)


def ci_matrix():
    return {"include": [dict(row, path=jar_path(row).relative_to(ROOT).as_posix()) for row in TARGETS.values()]}


if __name__ == "__main__":
    print(json.dumps(ci_matrix(), separators=(",", ":")))
