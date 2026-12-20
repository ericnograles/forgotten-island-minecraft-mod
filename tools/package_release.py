#!/usr/bin/env python3
"""Package the release using explicit source roots; never include local QA worlds."""
from pathlib import Path
from zipfile import ZIP_DEFLATED, ZipFile, ZipInfo

import argparse
from publishing.matrix import ROOT, TARGETS, OUTPUT, VERSION, filename, inspect_jar, jar_path, sha

SOURCE_ROOTS = (
    ".gitattributes", ".gitignore", "LICENSE", "README.md", "build.gradle", "settings.gradle",
    "gradle.properties", "gradlew", "gradlew.bat", "gradle", "src",
    "assets-src", "tools", "docs", ".github/workflows", "targets.json",
    "bedrock/build.py", "bedrock/campaign.py", "bedrock/adventure", "bedrock/package.json", "bedrock/package-lock.json", "bedrock/tsconfig.json",
    "bedrock/README.md", "bedrock/scripts", "bedrock/test",
    "fabric/src", "fabric/build.gradle", "fabric/settings.gradle", "fabric/shared.gradle", "fabric/gradle.properties",
    "neoforge/src", "neoforge/gradle", "neoforge/gradlew", "neoforge/gradlew.bat",
    "neoforge/build.gradle", "neoforge/settings.gradle", "neoforge/shared.gradle", "neoforge/gradle.properties",
)
EXCLUDED_PARTS = {"__pycache__", ".DS_Store"}
PRIVATE_PLANNING_FILES = {ROOT / "docs" / "adventure-tranche5-goal.md"}


def files_under(names):
    files = []
    for name in names:
        path = ROOT / name
        if not path.exists():
            raise FileNotFoundError(path)
        files.extend(path.rglob("*") if path.is_dir() else [path])
    return sorted(p for p in files if p.is_file()
                  and p not in PRIVATE_PLANNING_FILES
                  and not p.match("docs/evidence/adventure/clips/*.log")
                  and not EXCLUDED_PARTS.intersection(p.parts)
                  and not p.is_symlink())


def write_zip(path, entries):
    with ZipFile(path, "w", compression=ZIP_DEFLATED, compresslevel=9) as archive:
        for name, data, executable in sorted(entries):
            info = ZipInfo(name, date_time=(2026, 1, 1, 0, 0, 0))
            info.compress_type = ZIP_DEFLATED
            info.create_system = 3
            info.external_attr = (0o100755 if executable else 0o100644) << 16
            archive.writestr(info, data, compresslevel=9)
    with ZipFile(path) as archive:
        bad = archive.testzip()
        if bad:
            raise ValueError(f"Corrupt archive member: {bad}")


def package(incoming=None):
    paths = [incoming / filename(row) if incoming else jar_path(row) for row in TARGETS.values()]
    if incoming and {p.name for p in incoming.glob("*.jar")} != {p.name for p in paths}:
        raise ValueError("Expected one tested JAR per release target")
    jars = [(path, inspect_jar(path, row)) for path, row in zip(paths, TARGETS.values())]
    OUTPUT.mkdir(parents=True, exist_ok=True)
    release = OUTPUT / f"forgotten-island-{VERSION}.zip"
    source = OUTPUT / f"forgotten-island-{VERSION}-source.zip"
    entries = [(p.relative_to(ROOT).as_posix(), p.read_bytes(), False)
               for p in files_under(("README.md", "LICENSE", "docs"))]
    checksums = ""
    for path, digest in jars:
        data = path.read_bytes()
        (OUTPUT / path.name).write_bytes(data)
        entries.append((path.name, data, False))
        checksums += f"{digest}  {path.name}\n"
    entries.append(("SHA256SUMS.txt", checksums.encode(), False))
    write_zip(release, entries)
    prefix = source.stem + "/"
    write_zip(source, [(prefix + p.relative_to(ROOT).as_posix(), p.read_bytes(), p.name == "gradlew")
                       for p in files_under(SOURCE_ROOTS)])
    for path in (release, source):
        checksums += f"{sha(path)}  {path.name}\n"
    (OUTPUT / "SHA256SUMS.txt").write_text(checksums)
    print(checksums, end="")


if __name__ == "__main__":
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument("--incoming", type=Path, help="Directory of tested CI JARs")
    package(parser.parse_args().incoming)
