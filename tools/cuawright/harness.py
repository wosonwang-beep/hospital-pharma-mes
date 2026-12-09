"""
Reusable single-session SPA Playwright harness adhering to the cuawright-web
workspace contract and Hospital Pharmaceutical MES governance rules:
  - Single login using local mes_credential.py (never logged or persisted)
  - SPA navigation via history.pushState + PopStateEvent('popstate') (zero reload 401s)
  - Strict read-only Playwright route guard enabled by default
  - Desktop-only viewports (1440x1000 and 1280x900 per MES_DESKTOP_ONLY)
  - Automatic geometry probes (overflowX, tableOverflow, drawers, horizontal label/control pairing)
  - Append-only run directories: final_runs/run_<N>/screenshots/ + metrics.json + final_script_log.txt
"""
from __future__ import annotations

import hashlib
import json
import re
import sys
import time
from datetime import datetime, timezone, timedelta
from pathlib import Path
from typing import Any, Callable

from playwright.sync_api import Page, sync_playwright

REPO_ROOT = Path(__file__).resolve().parents[2]
CRED_DIR = Path(r"C:\Users\Administrator\.codex\tools\cuawright-mcp")
DESKTOP_VIEWPORTS: tuple[tuple[int, int], ...] = ((1440, 1000), (1280, 900))
CST = timezone(timedelta(hours=8))


def next_run_dir(workspace_dir: Path) -> Path:
    runs_root = workspace_dir / "final_runs"
    runs_root.mkdir(parents=True, exist_ok=True)
    existing = []
    for child in runs_root.iterdir():
        if child.is_dir():
            m = re.fullmatch(r"run_(\d+)", child.name)
            if m:
                existing.append(int(m.group(1)))
    next_id = max(existing, default=0) + 1
    run_dir = runs_root / f"run_{next_id}"
    (run_dir / "screenshots").mkdir(parents=True, exist_ok=True)
    return run_dir


def read_local_credentials() -> tuple[str, str]:
    if str(CRED_DIR) not in sys.path:
        sys.path.insert(0, str(CRED_DIR))
    import mes_credential  # type: ignore

    result = mes_credential.read_credentials()
    if isinstance(result, tuple) and len(result) == 2:
        return str(result[0]), str(result[1])
    if isinstance(result, dict):
        return str(result["username"]), str(result["password"])
    raise RuntimeError("Unexpected return shape from mes_credential.read_credentials()")


def verify_mandatory_rules_present() -> dict[str, Any]:
    """Verify mandatory MES test-data and dev rules exist on disk and record their SHA256."""
    files = {
        "MES_TEST_DATA_RULES.md": REPO_ROOT / "docs" / "development" / "MES_TEST_DATA_RULES.md",
        "MES_DEV_RULES.md": REPO_ROOT / "docs" / "development" / "MES_DEV_RULES.md",
    }
    records: dict[str, Any] = {}
    for name, path in files.items():
        if not path.is_file():
            raise FileNotFoundError(f"Mandatory MES governance file missing: {path}")
        records[name] = {
            "path": str(path),
            "sha256": hashlib.sha256(path.read_bytes()).hexdigest(),
        }
    return records


class MesCuaSession:
    """Single-session SPA Playwright runner with strict read-only protection by default."""

    def __init__(
        self,
        workspace_dir: Path,
        base_url: str = "http://localhost:5173",
        read_only: bool = True,
        allowed_write_paths: tuple[str, ...] = ("/api/v1/auth/login", "/api/v1/auth/refresh"),
    ) -> None:
        self.workspace_dir = workspace_dir
        self.base_url = base_url.rstrip("/")
        self.read_only = read_only
        self.allowed_write_paths = allowed_write_paths
        self.run_dir = next_run_dir(workspace_dir)
        self.shot_dir = self.run_dir / "screenshots"
        self.t0 = time.perf_counter()
        self.logs: list[str] = []
        self.console_errors: list[str] = []
        self.page_errors: list[str] = []
        self.http_errors: list[dict[str, Any]] = []
        self.blocked_writes: list[str] = []
        self.metrics: list[dict[str, Any]] = []
        self.failures: list[str] = []
        self._pw = None
        self._browser = None
        self._context = None
        self.page: Page | None = None

    def log(self, message: str) -> None:
        elapsed = time.perf_counter() - self.t0
        line = f"[{elapsed:6.2f}s] {message}"
        print(line, flush=True)
        self.logs.append(line)

    def __enter__(self) -> "MesCuaSession":
        self._pw = sync_playwright().start()
        self._browser = self._pw.chromium.launch(headless=True)
        self._context = self._browser.new_context(viewport={"width": 1440, "height": 1000})
        page = self._context.new_page()
        page.on("dialog", lambda d: d.accept())
        page.on(
            "console",
            lambda m: self.console_errors.append(m.text) if m.type == "error" else None,
        )
        page.on("pageerror", lambda e: self.page_errors.append(str(e)))

        if self.read_only:
            def _guard(route):
                req = route.request
                if req.method in ("POST", "PUT", "PATCH", "DELETE"):
                    if not any(allowed in req.url for allowed in self.allowed_write_paths):
                        self.blocked_writes.append(f"{req.method} {req.url}")
                        route.abort("blockedbyclient")
                        return
                route.continue_()

            page.route("**/api/**", _guard)

        page.on(
            "response",
            lambda r: self.http_errors.append({"status": r.status, "url": r.url})
            if "/api/" in r.url and r.status >= 400 and r.status != 401
            else None,
        )
        self.page = page
        return self

    def __exit__(self, exc_type, exc, tb) -> None:
        try:
            if self._browser:
                self._browser.close()
        finally:
            if self._pw:
                self._pw.stop()

    def login(self) -> None:
        assert self.page is not None
        username, password = read_local_credentials()
        self.log(f"Opening {self.base_url}/login at 1440x1000")
        self.page.goto(f"{self.base_url}/login", wait_until="domcontentloaded")
        self.page.wait_for_selector("input[type='password']", timeout=10000)
        self.page.fill(
            "input[type='text'], input:not([type='password']):not([type='hidden'])",
            username,
        )
        self.page.fill("input[type='password']", password)
        self.page.click("button[type='submit']")
        self.page.wait_for_url(lambda u: "/login" not in u, timeout=15000)
        self.page.wait_for_timeout(450)
        self.log("Logged in successfully (credentials never persisted)")

    def set_viewport(self, width: int, height: int, settle_ms: int = 250) -> None:
        assert self.page is not None
        self.page.set_viewport_size({"width": width, "height": height})
        if settle_ms > 0:
            self.page.wait_for_timeout(settle_ms)

    def spa_goto(self, path: str, wait_selector: str, timeout_ms: int = 12000, settle_ms: int = 450) -> None:
        assert self.page is not None
        self.page.evaluate(
            """(target) => {
                window.history.pushState({}, '', target);
                window.dispatchEvent(new PopStateEvent('popstate'));
            }""",
            path,
        )
        self.page.wait_for_selector(wait_selector, timeout=timeout_ms)
        if settle_ms > 0:
            self.page.wait_for_timeout(settle_ms)

    def check_horizontal_pairing(self, container_selector: str) -> dict[str, Any]:
        assert self.page is not None
        return self.page.evaluate(
            """(sel) => {
                const candidates = [...document.querySelectorAll(sel)];
                const root = candidates.find(el => {
                    const style = window.getComputedStyle(el);
                    const rect = el.getBoundingClientRect();
                    return style.display !== 'none' && style.visibility !== 'hidden' && rect.width > 0 && rect.height > 0;
                }) || candidates[0];
                if (!root) return { found: false, checked: 0, violations: [] };
                const violations = [];
                let checked = 0;
                for (const label of root.querySelectorAll('label')) {
                    const span = label.querySelector('.form-field-label');
                    const ctrl = label.querySelector('input, select, textarea, .ant-select, .ant-checkbox-wrapper');
                    if (!span || !ctrl) continue;
                    const sr = span.getBoundingClientRect();
                    const cr = ctrl.getBoundingClientRect();
                    if (sr.width === 0 || cr.width === 0) continue;
                    checked++;
                    if (sr.right > cr.left + 8 && cr.top >= sr.bottom - 2) {
                        violations.push({
                            label: span.textContent.trim(),
                            labelBottom: Math.round(sr.bottom),
                            ctrlTop: Math.round(cr.top),
                        });
                    }
                }
                return { found: true, checked, violations };
            }""",
            container_selector,
        )

    def press_escape_expect_modal_closed(self, wait_ms: int = 380) -> bool:
        assert self.page is not None
        self.page.keyboard.press("Escape")
        self.page.wait_for_timeout(wait_ms)
        return self.page.locator(".ant-modal-wrap:visible").count() == 0

    def capture(
        self,
        label: str,
        surface: str,
        state: str,
        viewport: tuple[int, int] = (1440, 1000),
        full_page: bool = True,
        pairing_selector: str | None = None,
        extra_probe: Callable[[Page], dict[str, Any]] | None = None,
    ) -> dict[str, Any]:
        assert self.page is not None
        self.set_viewport(viewport[0], viewport[1], settle_ms=250)
        base = self.page.evaluate(
            """() => {
                const docEl = document.documentElement;
                const overflowX = Math.max(0, docEl.scrollWidth - docEl.clientWidth);
                const drawers = document.querySelectorAll('.ant-drawer, .ant-drawer-content').length;
                let maxTableOverflow = 0;
                for (const tbl of document.querySelectorAll('.mes-report-results, .mes-report-identity')) {
                    const diff = tbl.scrollWidth - tbl.clientWidth;
                    if (diff > maxTableOverflow) maxTableOverflow = diff;
                }
                return {
                    viewport: { width: window.innerWidth, height: window.innerHeight },
                    overflowX,
                    tableOverflow: Math.max(0, maxTableOverflow),
                    drawers,
                    textLength: (document.body.innerText || '').trim().length,
                };
            }"""
        )
        entry: dict[str, Any] = {
            "label": label,
            "surface": surface,
            "state": state,
            "screenshot": f"screenshots/{label}.png",
            **base,
        }
        if pairing_selector:
            pairing = self.check_horizontal_pairing(pairing_selector)
            entry["pairing"] = pairing
            if pairing["violations"]:
                self.failures.append(f"{label}: horizontal pairing violations={len(pairing['violations'])}")
        if extra_probe:
            extra = extra_probe(self.page)
            entry.update(extra)

        if entry["overflowX"] > 0:
            self.failures.append(f"{label}: overflowX={entry['overflowX']}")
        if entry["tableOverflow"] > 0:
            self.failures.append(f"{label}: tableOverflow={entry['tableOverflow']}")
        if entry["drawers"] > 0:
            self.failures.append(f"{label}: drawers={entry['drawers']}")

        shot_path = self.shot_dir / f"{label}.png"
        self.page.screenshot(path=str(shot_path), full_page=full_page)
        self.metrics.append(entry)
        self.log(
            f"Captured {label} ({viewport[0]}x{viewport[1]}) | "
            f"overflowX={entry['overflowX']} tableOverflow={entry['tableOverflow']} drawers={entry['drawers']}"
        )
        return entry

    def finalize(self, suite_name: str, read_only_note: str) -> dict[str, Any]:
        if self.http_errors:
            self.failures.append(f"non-401 HTTP errors: {len(self.http_errors)}")
        if self.page_errors:
            self.failures.append(f"page errors: {len(self.page_errors)}")
        if self.blocked_writes:
            self.failures.append(f"blocked writes: {self.blocked_writes}")

        elapsed = round(time.perf_counter() - self.t0, 2)
        summary = {
            "suite": suite_name,
            "recordedAt": datetime.now(CST).isoformat(timespec="seconds"),
            "baseUrl": self.base_url,
            "readOnly": self.read_only,
            "runDir": str(self.run_dir),
            "elapsedSeconds": elapsed,
            "screenshots": len(self.metrics),
            "httpErrors": self.http_errors,
            "pageErrors": self.page_errors,
            "consoleErrors": self.console_errors,
            "blockedWrites": self.blocked_writes,
            "failures": self.failures,
            "passed": len(self.failures) == 0,
            "metrics": self.metrics,
        }
        (self.run_dir / "metrics.json").write_text(
            json.dumps(summary, ensure_ascii=False, indent=2), encoding="utf-8"
        )
        gate = {
            "recordedAt": summary["recordedAt"],
            "suite": suite_name,
            "readOnly": self.read_only,
            "note": read_only_note,
            "rulesCheckedOnDisk": verify_mandatory_rules_present(),
            "verdict": "ALLOW" if self.read_only else "REQUIRES_EXPLICIT_WRITE_AUTHORIZATION",
        }
        (self.run_dir / "data-admission-gate.json").write_text(
            json.dumps(gate, ensure_ascii=False, indent=2), encoding="utf-8"
        )
        self.log(
            f"DONE suite={suite_name} in {elapsed}s | shots={len(self.metrics)} | "
            f"httpErr={len(self.http_errors)} | pageErr={len(self.page_errors)} | "
            f"blockedWrites={len(self.blocked_writes)} | failures={len(self.failures)}"
        )
        (self.run_dir / "final_script_log.txt").write_text(
            "\n".join(self.logs) + "\n", encoding="utf-8"
        )
        return summary
