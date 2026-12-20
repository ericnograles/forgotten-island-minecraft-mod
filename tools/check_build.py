"""Reject empty test runs and check the player artifact before uploading it to CI."""
import argparse
from pathlib import Path
import re
import xml.etree.ElementTree as ET

from publishing.matrix import ROOT, TARGETS, inspect_jar, jar_path


def check(row, log):
    jar = jar_path(row)
    reports = list((jar.parent.parent / "test-results/test").glob("TEST-*.xml"))
    suites = [ET.parse(path).getroot() for path in reports]
    count = sum(int(s.attrib["tests"]) for s in suites)
    expected = sum(len(re.findall(r"@Test\b", p.read_text())) for p in (ROOT / "src/test/java").rglob("*.java"))
    if not expected or count < expected or any(int(s.attrib[k]) for s in suites for k in ("failures", "errors", "skipped")):
        raise ValueError(f"Missing or unsuccessful JUnit tests ({count}/{expected})")
    tests = sum(len(re.findall(r"@GameTest\(", p.read_text())) for p in (ROOT / "src/main/java").rglob("*.java"))
    passed = re.findall(r"All (\d+) required tests passed", log.read_text())
    if not tests or passed != [str(tests)]:
        raise ValueError(f"Expected {tests} passing GameTests, found {passed}")
    print(f"{count} JUnit and {tests} GameTests passed. {jar.name} SHA-256 {inspect_jar(jar, row)}")


if __name__ == "__main__":
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument("target", choices=TARGETS)
    parser.add_argument("log", type=Path)
    args = parser.parse_args()
    check(TARGETS[args.target], args.log)
