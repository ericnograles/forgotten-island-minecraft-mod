import json
import os
from pathlib import Path
import shutil
import tempfile
import tomllib
import unittest
from unittest.mock import patch
from zipfile import ZipFile

import release
from matrix import (RESOURCES, ROOT, TARGETS, VERSION, check_metadata, ci_matrix,
                    filename, inspect_jar, expected_resources, sha)


class ReleaseVerificationTest(unittest.TestCase):
    def setUp(self):
        temp = tempfile.TemporaryDirectory()
        self.addCleanup(temp.cleanup)
        self.root = Path(temp.name)
        self.env = {"GITHUB_REPOSITORY": "owner/repo", "RELEASE_TAG": f"v{VERSION}", "DRY_RUN": "false",
                    "CURSEFORGE_PROJECT_ID": "123", "MODRINTH_PROJECT_ID": "abc456"}
        self.enterContext(patch.dict(os.environ, self.env))
        self.enterContext(patch.object(release, "ROOT", self.root))
        self.enterContext(patch.object(release, "DESTINATION", self.root / "publish"))

    def metadata(self, row):
        neo = row["loader"] == "neoforge"
        base = ROOT / "neoforge/src/main/resources" if neo else RESOURCES
        descriptor = "META-INF/neoforge.mods.toml" if neo else "META-INF/mods.toml"
        if row["loader"] == "fabric":
            base, descriptor = ROOT / "fabric/src/main/resources", "fabric.mod.json"
        text = (base / descriptor).read_text()
        for key, value in dict(row, modVersion=VERSION).items():
            text = text.replace("${" + key + "}", str(value))
        return descriptor, text

    def package(self, row, omit=None, mixed=False):
        jar = self.root / filename(row)
        fabric = row["loader"] == "fabric"
        stub = bytes.fromhex("cafebabe000000") + bytes([row["java"] + 44])
        with ZipFile(jar, "w") as archive:
            archive.writestr(*self.metadata(row))
            if mixed:
                archive.writestr("META-INF/mods.toml" if fabric else "fabric.mod.json", "{}")
            if fabric:
                archive.writestr("com/forgottenisland/client/FabricClient.class", stub)
                archive.writestr("forgottenisland.accesswidener", "accessWidener v2 intermediary")
                name = "forgottenisland.mixins.json"
                config = json.loads((ROOT / "fabric/src/main/resources" / name).read_text())
                config["refmap"] = "mappings.json"
                archive.writestr(name, json.dumps(config))
                mappings = {}
                for mixin in config["mixins"] + config["client"]:
                    key = "com/forgottenisland/mixin/" + mixin
                    archive.writestr(key + ".class", stub)
                    mappings[key] = {"method": "remapped"}
                if omit != "mappings.json":
                    archive.writestr("mappings.json", json.dumps({"mappings": mappings}))
            for folder in (ROOT / "src/main/java", ROOT / "src/forge/java"):
                for path in folder.rglob("*.java"):
                    name = path.relative_to(folder).with_suffix(".class").as_posix()
                    archive.writestr(name, stub)
            for name, data in expected_resources(row):
                if name != omit:
                    archive.writestr(name, data)
        return jar, f"{sha(jar)}  {jar.name}\n"

    def test_matrix_and_tag(self):
        self.assertEqual(release.tag(), f"v{VERSION}")
        self.assertEqual(set(TARGETS), {item["id"] for item in ci_matrix()["include"]})
        self.assertTrue({"forge-1.20.1", "fabric-1.20.1", "neoforge-1.21.1", "neoforge-26.4.1"} <= set(TARGETS))
        for invalid in ("v0.4.0", VERSION, f"v{VERSION}\n", "../v" + VERSION):
            os.environ["RELEASE_TAG"] = invalid
            with self.assertRaises(ValueError):
                release.tag()

    def test_matching_release_and_checksum_failures(self):
        for row in TARGETS.values():
            with self.subTest(target=row["id"]):
                jar, sums = self.package(row)
                self.assertEqual(release.verify_jar(jar, sums, row), sums[:64])
                for invalid in ("", sums + sums, sums.replace(jar.name, "sources.jar")):
                    with self.assertRaisesRegex(ValueError, "exactly one"):
                        release.verify_jar(jar, invalid, row)
                with jar.open("ab") as stream:
                    stream.write(b"tampered")
                with self.assertRaisesRegex(ValueError, "checksum"):
                    release.verify_jar(jar, sums, row)

    def test_metadata(self):
        for row in TARGETS.values():
            _, text = self.metadata(row)
            if row["loader"] == "fabric":
                for field in (VERSION, row["minecraft"], row["loaderVersion"], row["apiVersion"],
                              "fabric-api", "FabricClient", "accessWidener", '"*"'):
                    with self.subTest(field=field), self.assertRaises(ValueError):
                        check_metadata(json.loads(text.replace(field, '"client"' if field == '"*"' else "wrong")), row)
                continue
            for before, after in ((VERSION, "0.4.0"), (row["minecraft"], "1.2.3"),
                                  (row["loaderVersion"], "99.9"), ('side="BOTH"', 'side="CLIENT"'),
                                  ('modLoader="javafml"', 'modLoader="other"'),
                                  ('type="required"', 'type="optional"') if row["loader"] == "neoforge"
                                  else ("mandatory=true", "mandatory=false")):
                with self.subTest(target=row["id"], field=before), self.assertRaises(ValueError):
                    check_metadata(tomllib.loads(text.replace(before, after)), row)

    def test_incomplete_and_mixed_jars(self):
        for row in TARGETS.values():
            jar, _ = self.package(row, omit="data/forgottenisland/dimension/moon.json")
            with self.assertRaisesRegex(ValueError, "Missing resource"):
                inspect_jar(jar, row)
            jar, _ = self.package(row, mixed=True)
            with self.assertRaisesRegex(ValueError, "descriptor"):
                inspect_jar(jar, row)
            if row["loader"] == "fabric":
                jar, _ = self.package(row, omit="mappings.json")
                with self.assertRaisesRegex(ValueError, "mixin"):
                    inspect_jar(jar, row)

    def test_github_artifacts_and_retries(self):
        files = [filename(row) for row in TARGETS.values()] + [
            f"forgotten-island-{VERSION}.zip", f"forgotten-island-{VERSION}-source.zip"]
        for name in files:
            (self.root / name).write_text(name)
        sums = "".join(f"{sha(self.root / name)}  {name}\n" for name in files)
        (self.root / "SHA256SUMS.txt").write_text(sums)
        with patch.object(release, "OUTPUT", self.root), patch.object(release, "gh") as gh, \
             patch.object(release.subprocess, "run") as view:
            view.return_value.returncode = 1
            release.github()
            args = gh.call_args.args
            self.assertEqual(args[:3], ("release", "create", f"v{VERSION}"))
            self.assertIn("--verify-tag", args)
            for name in files + ["SHA256SUMS.txt"]:
                self.assertIn(str(self.root / name), args)
            view.return_value.returncode = 0
            release.DESTINATION.mkdir()
            remote = release.DESTINATION / "SHA256SUMS.txt"
            remote.write_text(sums)
            release.github()
            self.assertEqual(gh.call_args.args[1], "download")
            remote.write_text("conflicting bytes")
            with self.assertRaisesRegex(ValueError, "overwrite"):
                release.github()
            (self.root / files[0]).write_text("altered")
            with self.assertRaisesRegex(ValueError, "changed"):
                release.github()

    def test_draft_checks_require_exact_commit_and_never_prepare_uploads(self):
        row = TARGETS["fabric-1.20.1"]
        jar, sums = self.package(row)
        os.environ.update(DRY_RUN="true", TARGET=row["id"], STORE="modrinth",
                          MODRINTH_PROJECT_ID="", GITHUB_SHA="a" * 40)
        draft = {"tag_name": release.tag(), "id": 123, "draft": True, "prerelease": True,
                 "target_commitish": os.environ["GITHUB_SHA"],
                 "assets": [{"id": 1, "name": jar.name}, {"id": 2, "name": "SHA256SUMS.txt"}]}

        def download(repo, asset_id, dest):
            self.assertEqual(repo, self.env["GITHUB_REPOSITORY"])
            dest.write_bytes({1: jar.read_bytes(), 2: sums.encode()}[asset_id])

        with patch.object(release, "gh", return_value=json.dumps([draft])) as gh, \
             patch.object(release, "download_draft_asset", download), patch.object(release, "output"):
            release.prepare()
            gh.assert_called_once_with("api", "repos/owner/repo/releases?per_page=100")
            self.assertFalse((release.DESTINATION / "release.json").exists())
            self.assertIn(row["apiVersion"], (release.DESTINATION / "changelog.md").read_text())
            os.environ["GITHUB_SHA"] = "b" * 40
            with self.assertRaisesRegex(ValueError, "commit SHA"):
                release.prepare()
            os.environ["DRY_RUN"] = "false"
            with self.assertRaisesRegex(ValueError, "MODRINTH_PROJECT_ID"):
                release.prepare()
            os.environ["MODRINTH_PROJECT_ID"] = "abc123"
            gh.return_value = json.dumps(draft)
            with self.assertRaisesRegex(ValueError, "Publish the matching"):
                release.prepare()

    def test_store_receipts_and_retry(self):
        for row in TARGETS.values():
            jar, sums = self.package(row)
            (self.root / "SHA256SUMS.txt").write_text(sums)
            for store, file_id in (("curseforge", 456), ("modrinth", "Version7")):
                with self.subTest(target=row["id"], store=store):
                    os.environ.update(TARGET=row["id"], STORE=store, FILE_ID=str(file_id))
                    assets = [jar.name, "SHA256SUMS.txt"]

                    def gh(*args):
                        if args[0] == "api":
                            return json.dumps({"tag_name": release.tag(), "id": 42, "draft": False,
                                               "published_at": "now", "prerelease": True,
                                               "assets": [{"name": f} for f in assets]})
                        if args[1] == "download":
                            shutil.copyfile(self.root / args[-1], release.DESTINATION / args[-1])
                        elif args[1] == "upload":
                            self.assertNotIn("--clobber", args)
                            assets.append(Path(shutil.copy(Path(args[3]), self.root)).name)
                        else:
                            self.fail(args)

                    with patch.object(release, "gh", gh), patch.object(release, "output") as output:
                        release.prepare()
                        self.assertEqual(output.call_args.args[0]["already_published"], "false")
                        self.assertEqual(output.call_args.args[0]["release_type"], "beta")
                        release.record()
                        self.assertEqual(assets[-1], f"{store}-{row['id']}-publication.json")
                        receipt = json.loads((self.root / assets[-1]).read_text())
                        self.assertEqual(receipt["file_id"], file_id)
                        release.prepare()
                        self.assertEqual(output.call_args.args[0]["already_published"], "true")
                        for key in receipt:
                            conflicting = {**receipt, key: None}
                            (self.root / assets[-1]).write_text(json.dumps(conflicting))
                            with self.assertRaisesRegex(ValueError, "Conflicting"):
                                release.prepare()


if __name__ == "__main__":
    unittest.main()
