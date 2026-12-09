"""
Built-in read-only MES desktop regression suites (MES_DESKTOP_ONLY: 1440x1000 & 1280x900).
Uses verified existing DEV records only, strictly avoids batch 655 and stopped R10 fixtures.
"""
from __future__ import annotations

from typing import Any, Callable
from playwright.sync_api import Page

from .harness import MesCuaSession


def _report_probe(page: Page) -> dict[str, Any]:
    return page.evaluate(
        """() => {
            const doc = document.querySelector('.mes-report-document');
            const rect = doc ? doc.getBoundingClientRect() : null;
            return {
                reportHeaders: [...document.querySelectorAll('.mes-report-results thead th')].map(e => e.textContent.trim()),
                reportDocWidth: rect ? Math.round(rect.width) : null,
                paperPreview: doc ? doc.classList.contains('paper-preview') : null,
                headingOrg: document.querySelector('.mes-report-heading p')?.textContent?.trim() || null,
                groupHeadings: [...document.querySelectorAll('.mes-report-group-heading th')].map(e => e.textContent.trim()),
                signers: document.querySelector('.mes-report-signers')?.textContent?.trim() || null,
            };
        }"""
    )


def run_inbound_suite(session: MesCuaSession) -> None:
    """Receipt T2 create page + centered line item modal (no submit)."""
    assert session.page is not None
    page = session.page
    session.set_viewport(1440, 1000, settle_ms=100)
    session.spa_goto("/wms/receipts/create", "[data-ui-template='T2']")

    def _t2_header_probe(p: Page) -> dict[str, Any]:
        return p.evaluate(
            """() => ({
                headerBackLinks: document.querySelectorAll('header a, header .ant-btn-link').length,
                inlineLineForms: document.querySelectorAll('.bpm-lines, .array-row').length,
            })"""
        )

    m = session.capture(
        "inbound_receipt_t2_1440",
        surface="receipt-t2-create",
        state="default",
        viewport=(1440, 1000),
        full_page=True,
        pairing_selector="form",
        extra_probe=_t2_header_probe,
    )
    if m.get("inlineLineForms", 0) > 0:
        session.failures.append("inbound_receipt_t2_1440: inline line forms reappeared")

    page.locator("button:has-text('新增物料明细')").first.click()
    page.wait_for_selector(".ant-modal-wrap:visible", timeout=6000)
    page.wait_for_timeout(280)
    session.capture(
        "inbound_receipt_modal_1440",
        surface="receipt-t2-line-modal",
        state="open",
        viewport=(1440, 1000),
        full_page=False,
        pairing_selector=".ant-modal-wrap",
    )
    session.capture(
        "inbound_receipt_modal_1280",
        surface="receipt-t2-line-modal",
        state="open",
        viewport=(1280, 900),
        full_page=False,
        pairing_selector=".ant-modal-wrap",
    )
    if not session.press_escape_expect_modal_closed():
        session.failures.append("inbound_receipt_modal: Escape did not close centered modal")
    session.capture(
        "inbound_receipt_t2_1280",
        surface="receipt-t2-create",
        state="default",
        viewport=(1280, 900),
        full_page=True,
        pairing_selector="form",
        extra_probe=_t2_header_probe,
    )


def run_quality_suite(session: MesCuaSession) -> None:
    """Incoming report #1020 (reading/paper), QC spec itemGroup modal, and production quality plan modal."""
    assert session.page is not None
    page = session.page

    # 1. Incoming Material Inspection Report (#1020)
    session.set_viewport(1440, 1000, settle_ms=100)
    session.spa_goto("/quality/inspection-reports/1020", ".mes-report-document")
    m1 = session.capture(
        "quality_incoming_report_reading_1440",
        surface="incoming-report-t3",
        state="reading",
        viewport=(1440, 1000),
        full_page=True,
        extra_probe=_report_probe,
    )
    if m1.get("reportHeaders") != ["检验项目", "标准规定", "检验结果"]:
        session.failures.append(f"incoming_report headers mismatch: {m1.get('reportHeaders')}")
    if not m1.get("headingOrg"):
        session.failures.append("incoming_report missing organizationName heading")

    page.get_by_role("button", name="查看纸张版式").click()
    page.wait_for_timeout(250)
    m_paper = session.capture(
        "quality_incoming_report_paper_1440",
        surface="incoming-report-t3",
        state="paper",
        viewport=(1440, 1000),
        full_page=True,
        extra_probe=_report_probe,
    )
    if not m_paper.get("paperPreview"):
        session.failures.append("incoming_report paperPreview toggle did not activate")
    page.get_by_role("button", name="返回阅读").click()
    page.wait_for_timeout(200)

    session.capture(
        "quality_incoming_report_reading_1280",
        surface="incoming-report-t3",
        state="reading",
        viewport=(1280, 900),
        full_page=True,
        extra_probe=_report_probe,
    )

    # 2. QC Specification Create -> Centered Item Modal (itemGroup)
    session.set_viewport(1440, 1000, settle_ms=100)
    session.spa_goto("/quality/specifications/create", ".qc-items")
    page.get_by_role("button", name="＋ 添加检验项目").click()
    page.wait_for_selector(".ant-modal-wrap .item-form", timeout=6000)
    page.wait_for_timeout(280)
    m_qc = session.capture(
        "quality_qc_spec_item_modal_1440",
        surface="qc-spec-item-group-modal",
        state="open",
        viewport=(1440, 1000),
        full_page=False,
        pairing_selector=".ant-modal-wrap .item-form",
        extra_probe=lambda p: {"hasItemGroupInput": p.locator("input[aria-label='检验分组']").count() == 1},
    )
    if not m_qc.get("hasItemGroupInput"):
        session.failures.append("qc_spec_item_modal missing 检验分组 input")
    session.capture(
        "quality_qc_spec_item_modal_1280",
        surface="qc-spec-item-group-modal",
        state="open",
        viewport=(1280, 900),
        full_page=False,
        pairing_selector=".ant-modal-wrap .item-form",
    )
    if not session.press_escape_expect_modal_closed():
        session.failures.append("qc_spec_item_modal: Escape did not close centered modal")

    # 3. Production Quality Plan Create -> Centered Balance Rule Modal
    session.set_viewport(1440, 1000, settle_ms=100)
    session.spa_goto("/quality/production-plans/create", "form")
    add_btn = page.locator("button:has-text('新增')").first
    if add_btn.count() == 1:
        add_btn.click()
        page.wait_for_selector(".ant-modal-wrap:visible", timeout=6000)
        page.wait_for_timeout(280)
        session.capture(
            "quality_plan_array_modal_1440",
            surface="quality-array-t2-modal",
            state="open",
            viewport=(1440, 1000),
            full_page=False,
            pairing_selector=".ant-modal-wrap",
        )
        session.capture(
            "quality_plan_array_modal_1280",
            surface="quality-array-t2-modal",
            state="open",
            viewport=(1280, 900),
            full_page=False,
            pairing_selector=".ant-modal-wrap",
        )
        if not session.press_escape_expect_modal_closed():
            session.failures.append("quality_plan_array_modal: Escape did not close centered modal")


def run_finished_suite(session: MesCuaSession) -> None:
    """Finished product inspection report #97 (non-655, FLOW-02 3-column reading & paper)."""
    assert session.page is not None
    page = session.page
    session.set_viewport(1440, 1000, settle_ms=100)
    session.spa_goto("/finished/reports/97", ".mes-report-document")
    page.wait_for_timeout(200)

    m1 = session.capture(
        "finished_report_reading_1440",
        surface="finished-report-t3",
        state="reading",
        viewport=(1440, 1000),
        full_page=True,
        extra_probe=_report_probe,
    )
    if m1.get("reportHeaders") != ["检验项目", "标准规定", "检验结果"]:
        session.failures.append(f"finished_report headers mismatch: {m1.get('reportHeaders')}")
    if not m1.get("headingOrg"):
        session.failures.append("finished_report missing organizationName heading")

    page.get_by_role("button", name="查看纸张版式").click()
    page.wait_for_timeout(250)
    m_paper = session.capture(
        "finished_report_paper_1440",
        surface="finished-report-t3",
        state="paper",
        viewport=(1440, 1000),
        full_page=True,
        extra_probe=_report_probe,
    )
    if not m_paper.get("paperPreview"):
        session.failures.append("finished_report paperPreview toggle did not activate")
    page.get_by_role("button", name="返回阅读").click()
    page.wait_for_timeout(200)

    session.capture(
        "finished_report_reading_1280",
        surface="finished-report-t3",
        state="reading",
        viewport=(1280, 900),
        full_page=True,
        extra_probe=_report_probe,
    )


def run_production_suite(session: MesCuaSession) -> None:
    """Production Order T2 create form (optional workshop field & localized 子批序号)."""
    session.set_viewport(1440, 1000, settle_ms=100)
    session.spa_goto("/production/orders/create", "form")

    def _prod_probe(p: Page) -> dict[str, Any]:
        return {
            "hasWorkshopField": p.locator("input[aria-label='生产车间']").count() >= 1
            or p.get_by_text("生产车间").count() >= 1,
            "hasRawSequenceNo": p.locator("th", has_text="sequenceNo").count() > 0,
        }

    m1 = session.capture(
        "production_order_create_1440",
        surface="production-order-workshop",
        state="default",
        viewport=(1440, 1000),
        full_page=True,
        pairing_selector="form",
        extra_probe=_prod_probe,
    )
    if not m1.get("hasWorkshopField"):
        session.failures.append("production_order_create missing 生产车间 field")
    if m1.get("hasRawSequenceNo"):
        session.failures.append("production_order_create leaked raw sequenceNo header")

    session.capture(
        "production_order_create_1280",
        surface="production-order-workshop",
        state="default",
        viewport=(1280, 900),
        full_page=True,
        pairing_selector="form",
        extra_probe=_prod_probe,
    )


def run_quality_remaining_suite(session: MesCuaSession) -> None:
    """
    All remaining un-audited Quality Management & Finished Quality subpages/execution routes
    (18 surfaces x 2 desktop viewports = 36 screenshots). Strictly read-only, non-655, non-R10.
    """
    routes: list[tuple[str, str, str, str, str | None]] = [
        # (key, path, wait_selector, state, pairing_selector)
        ("q_inc_req_create", "/quality/inspection-requests/create", "form", "default", "form"),
        ("q_sampling_create", "/quality/sampling-tasks/create", "form", "default", "form"),
        ("q_sampling_execute", "/quality/sampling-tasks/880/execute", "main, .incoming-detail, .admin-page", "execute", None),
        ("q_insp_task_create", "/quality/inspection-tasks/create", "form", "default", "form"),
        ("q_insp_task_execute", "/quality/inspection-tasks/859/execute", "main, .incoming-detail, .admin-page", "execute", None),
        ("q_insp_report_create", "/quality/inspection-reports/create", "form", "default", "form"),
        ("q_deviation_create", "/deviations/create", "form", "default", "form"),
        ("q_prod_test_create", "/quality/production-tests/create", "form", "default", "form"),
        ("q_fin_req_list", "/finished/requests", ".ant-table, table, main", "default", None),
        ("q_fin_req_create", "/finished/requests/create", "form", "default", "form"),
        ("q_fin_req_detail", "/finished/requests/107", ".finished-detail, main", "default", None),
        ("q_fin_sampling_list", "/finished/sampling", ".ant-table, table, main", "default", None),
        ("q_fin_sampling_detail", "/finished/sampling/106", ".finished-detail, main", "default", None),
        ("q_fin_tests_list", "/finished/tests", ".ant-table, table, main", "default", None),
        ("q_fin_tests_detail", "/finished/tests/513", "main, .admin-page", "default", None),
        ("q_fin_qa_reviews", "/finished/qa-reviews", ".ant-table, table, main", "default", None),
        ("q_fin_releases_list", "/finished/releases", ".ant-table, table, main", "default", None),
        ("q_batch_balance", "/production/batches/325/balance", "main, .admin-page", "default", None),
    ]

    def _page_probe(p: Page) -> dict[str, Any]:
        return p.evaluate(
            """() => {
                const h1 = document.querySelector('main h1, .admin-page-header h1, h1')?.textContent?.trim() || null;
                const template = document.querySelector('[data-ui-template]')?.getAttribute('data-ui-template') || null;
                const headerBackLinks = document.querySelectorAll('.admin-page-header a, .admin-page-header .ant-btn-link').length;
                const alerts = [...document.querySelectorAll('.ant-alert-error .ant-alert-message')].map(e => e.textContent.trim());
                return { h1, template, headerBackLinks, errorAlerts: alerts };
            }"""
        )

    for key, path, wait_sel, state, pairing_sel in routes:
        session.set_viewport(1440, 1000, settle_ms=80)
        session.spa_goto(path, wait_sel, timeout_ms=12000, settle_ms=420)
        m1440 = session.capture(
            f"{key}_1440",
            surface=key,
            state=state,
            viewport=(1440, 1000),
            full_page=True,
            pairing_selector=pairing_sel,
            extra_probe=_page_probe,
        )
        if m1440.get("errorAlerts"):
            session.failures.append(f"{key}_1440: errorAlerts={m1440['errorAlerts']}")
        session.capture(
            f"{key}_1280",
            surface=key,
            state=state,
            viewport=(1280, 900),
            full_page=True,
            pairing_selector=pairing_sel,
            extra_probe=_page_probe,
        )


def run_quality_medium_polish_suite(session: MesCuaSession) -> None:
    """Verify all 7 cleared MEDIUM UI debts across 7 surfaces (14 screenshots at 1440 & 1280)."""
    assert session.page is not None
    page = session.page

    # 1. UX-QM-M01: QcSpecificationDetailView maintainer display name
    session.set_viewport(1440, 1000, settle_ms=80)
    session.spa_goto("/quality/specifications/1635", ".qc-revision-card")
    page.wait_for_timeout(350)
    session.capture("m_qc_spec_detail_1440", "m_qc_spec_detail", "default", (1440, 1000), True)
    session.capture("m_qc_spec_detail_1280", "m_qc_spec_detail", "default", (1280, 900), True)

    # 2. UX-QM-M02: ProductionQualityList Chinese itemName
    session.set_viewport(1440, 1000, settle_ms=80)
    session.spa_goto("/quality/production-tests", ".result-card")
    page.wait_for_timeout(350)
    session.capture("m_prod_test_list_1440", "m_prod_test_list", "default", (1440, 1000), True)
    session.capture("m_prod_test_list_1280", "m_prod_test_list", "default", (1280, 900), True)

    # 3. UX-T2-M01: ReceiptLiveView centered line modal full-width lookup selects
    session.set_viewport(1440, 1000, settle_ms=80)
    session.spa_goto("/wms/receipts/create", "[data-ui-template='T2']")
    page.locator("button:has-text('新增物料明细')").first.click()
    page.wait_for_selector(".ant-modal-wrap:visible", timeout=6000)
    page.wait_for_timeout(280)
    session.capture("m_receipt_line_modal_1440", "m_receipt_line_modal", "open", (1440, 1000), False, ".ant-modal-wrap")
    session.capture("m_receipt_line_modal_1280", "m_receipt_line_modal", "open", (1280, 900), False, ".ant-modal-wrap")
    session.press_escape_expect_modal_closed()

    # 4. UX-T2-M02: IncomingFormFields balance-rule modal legend sizing
    session.set_viewport(1440, 1000, settle_ms=80)
    session.spa_goto("/quality/production-plans/create", "form")
    page.locator("button:has-text('新增')").first.click()
    page.wait_for_selector(".ant-modal-wrap:visible", timeout=6000)
    page.wait_for_timeout(280)
    session.capture("m_quality_plan_modal_1440", "m_quality_plan_modal", "open", (1440, 1000), False, ".ant-modal-wrap")
    session.capture("m_quality_plan_modal_1280", "m_quality_plan_modal", "open", (1280, 900), False, ".ant-modal-wrap")
    session.press_escape_expect_modal_closed()

    # 5. UX-QR-M01: Sampling execute Beijing timestamps & trimmed quantities
    session.set_viewport(1440, 1000, settle_ms=80)
    session.spa_goto("/quality/sampling-tasks/880/execute", "main, .admin-page")
    page.wait_for_timeout(350)
    session.capture("m_sampling_execute_1440", "m_sampling_execute", "execute", (1440, 1000), True)
    session.capture("m_sampling_execute_1280", "m_sampling_execute", "execute", (1280, 900), True)

    # 6. UX-QR-M02: Inspection task execute human-readable execution card (no raw PK 723/724)
    session.set_viewport(1440, 1000, settle_ms=80)
    session.spa_goto("/quality/inspection-tasks/859/execute", "main, .admin-page")
    page.wait_for_timeout(350)
    session.capture("m_insp_task_execute_1440", "m_insp_task_execute", "execute", (1440, 1000), True)
    session.capture("m_insp_task_execute_1280", "m_insp_task_execute", "execute", (1280, 900), True)

    # 7. UX-QR-M03: Incoming request create unified input/select borders
    session.set_viewport(1440, 1000, settle_ms=80)
    session.spa_goto("/quality/inspection-requests/create", "form")
    page.wait_for_timeout(250)
    session.capture("m_inc_req_create_1440", "m_inc_req_create", "default", (1440, 1000), True, "form")
    session.capture("m_inc_req_create_1280", "m_inc_req_create", "default", (1280, 900), True, "form")


SUITES: dict[str, Callable[[MesCuaSession], None]] = {
    "inbound": run_inbound_suite,
    "quality": run_quality_suite,
    "finished": run_finished_suite,
    "production": run_production_suite,
    "quality_remaining": run_quality_remaining_suite,
    "quality_medium_polish": run_quality_medium_polish_suite,
}
