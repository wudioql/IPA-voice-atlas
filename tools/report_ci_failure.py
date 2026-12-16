"""Expose concise unittest failures in the Actions check annotation."""
import os
import re
import sys
from pathlib import Path


def failure_summary(lines: list[str]) -> str:
    headings = [i for i, line in enumerate(lines) if line.startswith(("ERROR: ", "FAIL: "))]
    excerpts = []
    for start in headings:
        end = next((i for i in range(start + 1, len(lines))
                    if lines[i].startswith(("ERROR: ", "FAIL: ", "Ran ", "FAILED (", "OK ("))), len(lines))
        block = lines[start:end]
        location = next((line.strip() for line in reversed(block)
                         if line.lstrip().startswith('File "') and "tests/" in line), "")
        exception = next((line.strip() for line in reversed(block)
                          if re.match(r"^(?:[\w.]*Error|AssertionError|Exception|ValueError|RuntimeError):", line.strip())), "")
        details = [lines[start]]
        if location:
            details.append(location)
        if exception:
            details.append(exception)
        for i, line in enumerate(block):
            if line.strip() == "Call log:":
                details.extend(item.strip() for item in block[i:i + 4])
                break
        excerpts.append("\n".join(details))
    summary = [line for line in lines if line.startswith(("Ran ", "FAILED (", "OK ("))]
    return "\n\n".join(excerpts + summary) or "No unittest failure block found; see the workflow summary for output tail."


def main() -> None:
    log_path = Path(sys.argv[1])
    lines = log_path.read_text(encoding="utf-8", errors="replace").splitlines()
    report = failure_summary(lines)
    escaped = report.replace("%", "%25").replace("\r", "%0D").replace("\n", "%0A")
    print(f"::error title=Test suite failure::{escaped}")
    with open(os.environ["GITHUB_STEP_SUMMARY"], "a", encoding="utf-8") as summary:
        summary.write("### Test failure summary\n\n```text\n")
        summary.write(report)
        summary.write("\n```\n\n### Test output tail\n\n```text\n")
        summary.write("\n".join(lines[-30:]))
        summary.write("\n```\n")


if __name__ == "__main__":
    main()
