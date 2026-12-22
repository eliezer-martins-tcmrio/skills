#!/usr/bin/env python3
"""Scan added diff lines for bypass candidates. Hits require human/agent judgment."""
import re, sys
MARKERS = [
    ("suppression", r"eslint-disable|@ts-(ignore|expect-error|nocheck)|#\s*noqa|#\s*type:\s*ignore|pylint:\s*disable|rubocop:\s*disable|@SuppressWarnings|nolint|biome-ignore|#pragma\s+warning\s+disable"),
    ("test-dodge", r"\.(only|skip)\s*\(|\b(xit|xdescribe|xtest)\s*\(|@pytest\.mark\.skip|@unittest\.skip|\bt\.Skip\s*\("),
    ("hook-bypass", r"--no-verify\b"),
    ("tls-bypass", r"rejectUnauthorized\s*:\s*false|verify\s*=\s*False|InsecureSkipVerify|NODE_TLS_REJECT_UNAUTHORIZED"),
    ("type-bypass", r"\bas\s+any\b|\bas\s+unknown\s+as\b"),
    ("error-swallow", r"except(\s+\w+)?\s*:\s*pass\b|catch\s*(\([^)]*\))?\s*\{\s*\}"),
    ("unsafe-html", r"dangerouslySetInnerHTML|bypassSecurityTrust"),
    ("sync-hack", r"\btime\.sleep\s*\(|\bThread\.sleep\s*\("),
]
FILE = re.compile(r"^\+\+\+ b/(.+)$")
HUNK = re.compile(r"^@@ -\d+(?:,\d+)? \+(\d+)")
def main():
    for stream in (sys.stdin, sys.stdout, sys.stderr):
        stream.reconfigure(encoding="utf-8", errors="replace")
    path, line_no, hits = None, 0, 0
    for raw in sys.stdin:
        line = raw.rstrip("\n")
        m = FILE.match(line)
        if m: path = m.group(1); continue
        m = HUNK.match(line)
        if m: line_no = int(m.group(1)); continue
        if path is None or line.startswith("---"): continue
        if line.startswith("+"):
            content = line[1:]
            for category, pattern in MARKERS:
                if re.search(pattern, content):
                    print(f"{path}:{line_no}\t{category}\t{content.strip()[:180]}")
                    hits += 1; break
            line_no += 1
        elif line.startswith("-") or line.startswith("\\"): continue
        else: line_no += 1
    print(f"scan: {hits} candidate(s)", file=sys.stderr)
    return 0
if __name__ == "__main__": raise SystemExit(main())
