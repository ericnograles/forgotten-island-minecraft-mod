"""Publish tested archives to GitHub and verify each store transfer before recording it."""
import argparse
import json
import os
from pathlib import Path
import re
import subprocess

from matrix import OUTPUT, ROOT, TARGETS, VERSION, filename, inspect_jar, sha

DESTINATION = ROOT / "build/store"
STORES = ("curseforge", "modrinth")


def gh(*args):
    return subprocess.check_output(["gh", *args], text=True)


def tag():
    value = os.environ["RELEASE_TAG"]
    if value != "v" + VERSION:
        raise ValueError(f"Release tag must exactly match targets.json (v{VERSION})")
    return value


def verify_jar(path, checksums, row):
    matches = re.findall(r"^([a-fA-F0-9]{64}) [ *]" + re.escape(path.name) + r"$",
                         checksums, re.MULTILINE)
    if len(matches) != 1:
        raise ValueError("SHA256SUMS.txt must contain exactly one entry for the release JAR")
    if sha(path) != matches[0].lower():
        raise ValueError("Release JAR checksum does not match SHA256SUMS.txt")
    return inspect_jar(path, row)


def github():
    """Only create releases for pre-existing tags. Never overwrite published bytes on retries."""
    release_tag = tag()
    repo = os.environ["GITHUB_REPOSITORY"]
    checksums = (OUTPUT / "SHA256SUMS.txt").read_text()
    files = [filename(row) for row in TARGETS.values()] + [
        f"forgotten-island-{VERSION}.zip", f"forgotten-island-{VERSION}-source.zip"]
    expected = "".join(f"{sha(OUTPUT / name)}  {name}\n" for name in files)
    if checksums != expected:
        raise ValueError("Distribution changed after packaging")
    files.append("SHA256SUMS.txt")
    args = ["release", "create", release_tag, "--repo", repo, "--verify-tag", "--generate-notes",
            "--title", f"Forgotten Island {VERSION}"]
    if "-" in VERSION:
        args.append("--prerelease")
    if subprocess.run(["gh", "release", "view", release_tag, "--repo", repo],
                      stdout=subprocess.DEVNULL).returncode == 0:
        DESTINATION.mkdir(parents=True, exist_ok=True)
        gh("release", "download", release_tag, "--repo", repo, "--dir", str(DESTINATION),
           "--clobber", "--pattern", "SHA256SUMS.txt")
        if (DESTINATION / "SHA256SUMS.txt").read_text() != checksums:
            raise ValueError("Existing release differs from this build. Refusing to overwrite it")
        print("Release already exists with matching checksums")
        return
    print(gh(*args, *(str(OUTPUT / name) for name in files)))


def valid_id(store, identifier):
    return (type(identifier) is int and identifier > 0 if store == "curseforge"
            else isinstance(identifier, str) and bool(re.fullmatch(r"[A-Za-z0-9]+", identifier)))


def receipt_matches(receipt, expected):
    return (all(receipt.get(key) == value for key, value in expected.items())
            and valid_id(expected["store"], receipt.get("file_id")))


def receipt_name(expected):
    return f"{expected['store']}-{expected['target']}-publication.json"


def output(values):
    if os.environ.get("GITHUB_OUTPUT"):
        with open(os.environ["GITHUB_OUTPUT"], "a") as stream:
            for key, value in values.items():
                stream.write(f"{key}={value}\n")


def get_release(repo, release_tag, dry_run):
    if dry_run:
        # Draft releases have no public tag endpoint. Only trust a draft for this checkout.
        releases = json.loads(gh("api", f"repos/{repo}/releases?per_page=100"))
        drafts = [r for r in releases if r["draft"] and r["tag_name"] == release_tag]
        if drafts:
            if len(drafts) != 1 or drafts[0]["target_commitish"] != os.environ["GITHUB_SHA"]:
                raise ValueError("Expected one release draft targeting the selected commit SHA")
            return drafts[0]
    release = json.loads(gh("api", f"repos/{repo}/releases/tags/{release_tag}"))
    if release["draft"] or not release.get("published_at") or release["tag_name"] != release_tag:
        raise ValueError("Publish the matching GitHub release before syncing it")
    return release


def download_draft_asset(repo, asset_id, destination):
    with destination.open("wb") as stream:
        subprocess.run(["gh", "api", f"repos/{repo}/releases/assets/{int(asset_id)}",
                        "-H", "Accept: application/octet-stream"], stdout=stream, check=True)


def prepare():
    release_tag, repo = tag(), os.environ["GITHUB_REPOSITORY"]
    store = os.environ["STORE"]
    if store not in STORES:
        raise ValueError("Unknown store")
    row = TARGETS[os.environ["TARGET"]]
    dry_run = os.environ.get("DRY_RUN") == "true"
    project = os.environ.get(f"{store.upper()}_PROJECT_ID", "")
    if not re.fullmatch(r"[1-9]\d*" if store == "curseforge" else r"[A-Za-z0-9]+", project):
        message = f"Set the {store.upper()}_PROJECT_ID repository variable before publishing"
        if not dry_run:
            raise ValueError(message)
        print("::warning::" + message)
    release = get_release(repo, release_tag, dry_run)
    assets = [a["name"] for a in release["assets"]]
    DESTINATION.mkdir(parents=True, exist_ok=True)

    def download(name):
        if assets.count(name) != 1:
            raise ValueError(f"Expected exactly one {name} on the release")
        if release["draft"]:
            asset = release["assets"][assets.index(name)]
            download_draft_asset(repo, asset["id"], DESTINATION / name)
        else:
            gh("release", "download", release_tag, "--repo", repo, "--dir", str(DESTINATION),
               "--clobber", "--pattern", name)
        return DESTINATION / name

    jar = download(filename(row))
    digest = verify_jar(jar, download("SHA256SUMS.txt").read_text(), row)
    expected = {"repository": repo, "tag": release_tag, "release_id": release["id"],
                "store": store, "project_id": project, "target": row["id"],
                "filename": jar.name, "sha256": digest}
    receipt = receipt_name(expected)
    published = receipt in assets
    if published and not receipt_matches(json.loads(download(receipt).read_text()), expected):
        raise ValueError("Conflicting publication receipt. Inspect the release before retrying")
    if not dry_run:
        (DESTINATION / "release.json").write_text(json.dumps(expected, indent=2) + "\n")
    install = f"Minecraft {row['minecraft']} · {row['loader']} {row['loaderVersion']} · Java {row['java']}"
    if row["loader"] == "fabric":
        install += f" · Requires Fabric API {row['apiVersion']}"
    notes = release.get("body") or f"Forgotten Island {VERSION}"
    (DESTINATION / "changelog.md").write_text(f"{install}\n\n{notes}\n")
    output({"jar": str(jar.relative_to(ROOT)), "version": VERSION,
            "release_type": "beta" if release["prerelease"] else "release",
            "already_published": str(published).lower()})
    print(f"Verified {jar.name} for {store}, SHA-256 {digest}, already submitted {published}")


def record():
    receipt = json.loads((DESTINATION / "release.json").read_text())
    store = receipt["store"]
    identifier = os.environ["FILE_ID"]
    if store == "curseforge":
        identifier = int(identifier)
    if not valid_id(store, identifier) or receipt["tag"] != tag():
        raise ValueError("Invalid publication identifier or release tag")
    receipt["file_id"] = identifier
    path = DESTINATION / receipt_name(receipt)
    path.write_text(json.dumps(receipt, indent=2) + "\n")
    gh("release", "upload", receipt["tag"], str(path), "--repo", receipt["repository"])
    print(f"Recorded {store} file {identifier} on GitHub release {receipt['tag']}")


if __name__ == "__main__":
    commands = {"prepare": prepare, "record": record, "github": github, "check-tag": tag}
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument("command", choices=commands)
    commands[parser.parse_args().command]()
