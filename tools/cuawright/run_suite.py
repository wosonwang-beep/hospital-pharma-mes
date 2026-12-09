"""
CLI entrypoint for fast CUAWright-style single-session SPA verification on MES 5173/8086.

Usage:
    python tools/cuawright/run_suite.py --suite quality
    python tools/cuawright/run_suite.py --suite all --emit-manifest
"""
from __future__ import annotations

import argparse
import hashlib
import json
import sys
from pathlib import Path

# Support direct execution (`python tools/cuawright/run_suite.py`) without PYTHONPATH hacks.
REPO_ROOT = Path(__file__).resolve().parents[2]
if str(REPO_ROOT) not in sys.path:
    sys.path.insert(0, str(REPO_ROOT))

from tools.cuawright.harness import MesCuaSession, verify_mandatory_rules_present
from tools.cuawright.suites import SUITES


def emit_manifest_skeleton(summary: dict, run_dir: Path) -> Path:
    """
    Emit a draft mes-ui-ux-audit manifest skeleton (MES_DESKTOP_ONLY).
    IMPORTANT: original_resolution_viewed is intentionally set to False and verdict to
    'PENDING VISUAL REVIEW' so automated runs NEVER bypass original-resolution human/subagent review.
    """
    approval_path = REPO_ROOT / "docs/development/decisions/MES_DESKTOP_ONLY_SCOPE_20261204_APPROVED.md"
    approval_sha = hashlib.sha256(approval_path.read_bytes()).hexdigest() if approval_path.is_file() else ""
    ui_skill = Path(r"C:\Users\Administrator\.agents\skills\ui-ux-pro-max\SKILL.md")
    ui_sha = hashlib.sha256(ui_skill.read_bytes()).hexdigest() if ui_skill.is_file() else ""

    paired_surfaces: dict[tuple[str, str], set[int]] = {}
    for m in summary["metrics"]:
        vp = int(m["viewport"]["width"])
        paired_surfaces.setdefault((m["surface"], m["state"]), set()).add(vp)

    expected = [
        {"surface": s, "states": [st]}
        for (s, st), vps in paired_surfaces.items()
        if {1440, 1280}.issubset(vps)
    ]

    screenshots = []
    for m in summary["metrics"]:
        if {1440, 1280}.issubset(paired_surfaces.get((m["surface"], m["state"]), set())):
            screenshots.append(
                {
                    "surface": m["surface"],
                    "state": m["state"],
                    "viewport": int(m["viewport"]["width"]),
                    "path": m["screenshot"],
                    "original_resolution_viewed": False,
                    "review": {},
                }
            )

    draft = {
        "audit_id": f"CUAWRIGHT-{summary['suite'].upper()}-DRAFT",
        "applicability": {
            "mode": "MES_DESKTOP_ONLY",
            "approval": str(approval_path),
            "approval_sha256": approval_sha,
        },
        "source": {
            "url": summary["baseUrl"],
            "note": "Fill source_hash and design_lock after completing original-resolution visual audit.",
        },
        "reviewer": {
            "executor": "Codex SELF-REVIEW",
            "skill": "mes-ui-ux-audit",
            "ui_ux_pro_max_path": str(ui_skill),
            "ui_ux_pro_max_sha256": ui_sha,
        },
        "required_viewports": [1440, 1280],
        "expected_surfaces": expected,
        "screenshots": screenshots,
        "interaction_checks": [
            {"name": f"cuawright_suite_{summary['suite']}", "status": "PASS" if summary["passed"] else "FAIL", "evidence": "final_script_log.txt"}
        ],
        "geometry_checks": [
            {"name": "desktop_overflow_drawer_pairing_checks", "status": "PASS" if summary["passed"] else "FAIL", "evidence": "metrics.json"}
        ],
        "verdict": "PENDING VISUAL REVIEW",
    }
    out = run_dir / "audit-manifest.draft.json"
    out.write_text(json.dumps(draft, ensure_ascii=False, indent=2), encoding="utf-8")
    return out


def main() -> int:
    parser = argparse.ArgumentParser(description="MES CUAWright single-session SPA verification runner")
    parser.add_argument(
        "--suite",
        choices=["all", *SUITES.keys()],
        default="all",
        help="Read-only regression suite to execute (default: all)",
    )
    parser.add_argument("--base-url", default="http://localhost:5173", help="Frontend base URL")
    parser.add_argument(
        "--out",
        default=None,
        help="Workspace output directory (default: private-data-audit/cuawright-regression/<suite>)",
    )
    parser.add_argument(
        "--emit-manifest",
        action="store_true",
        help="Emit a draft mes-ui-ux-audit manifest skeleton (original_resolution_viewed=false)",
    )
    args = parser.parse_args()

    # Fail closed if mandatory governance docs are missing
    verify_mandatory_rules_present()

    workspace_dir = (
        Path(args.out)
        if args.out
        else REPO_ROOT / "private-data-audit" / "cuawright-regression" / args.suite
    )
    workspace_dir.mkdir(parents=True, exist_ok=True)
    plan_file = workspace_dir / "plan.md"
    if not plan_file.exists():
        plan_file.write_text(
            f"# CUAWright Read-Only Regression Plan — {args.suite}\n\n"
            f"- Base URL: `{args.base_url}`\n"
            f"- Mode: `MES_DESKTOP_ONLY` (`1440x1000`, `1280x900`), strictly read-only route guard.\n"
            f"- Governance: Physically read `docs/development/MES_TEST_DATA_RULES.md` and `MES_DEV_RULES.md §9/9A` before each run.\n",
            encoding="utf-8",
        )

    selected = list(SUITES.keys()) if args.suite == "all" else [args.suite]
    with MesCuaSession(workspace_dir=workspace_dir, base_url=args.base_url, read_only=True) as session:
        session.login()
        for name in selected:
            session.log(f"--- Running suite: {name} ---")
            SUITES[name](session)
        summary = session.finalize(
            suite_name=args.suite,
            read_only_note="Strictly read-only Playwright route guard; verified non-655/non-R10 DEV targets.",
        )

    if args.emit_manifest:
        draft_path = emit_manifest_skeleton(summary, Path(summary["runDir"]))
        print(f"Manifest draft written to: {draft_path}")

    if not summary["passed"]:
        print("FAILURES:", summary["failures"], file=sys.stderr)
        return 1
    return 0


if __name__ == "__main__":
    raise SystemExit(main())
