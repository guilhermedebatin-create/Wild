#!/usr/bin/env python3
import json
import os
import subprocess
import sys


def main():
    try:
        payload = json.load(sys.stdin)
    except Exception:
        print("{}")
        return 0

    if payload.get("error"):
        print("{}")
        return 0

    args = (payload.get("toolCall") or {}).get("args") or {}
    target = args.get("TargetFile") or args.get("target_file") or ""
    if not target.endswith(".js") or "/prototype/" not in target.replace("\\", "/"):
        print("{}")
        return 0

    if not os.path.isfile(target):
        print("{}")
        return 0

    res = subprocess.run(["node", "--check", target], capture_output=True, text=True)
    if res.returncode == 0:
        print("{}")
        return 0

    err = (res.stderr or res.stdout or "Unknown syntax error").strip()
    out = {
        "overwriteResult": (
            f"SYNTAX ERROR detected by workspace hook (node --check) in {target}:\n"
            f"{err}\n"
            "Fix this syntax error immediately before proceeding."
        )
    }
    print(json.dumps(out))
    return 0


if __name__ == "__main__":
    sys.exit(main())
