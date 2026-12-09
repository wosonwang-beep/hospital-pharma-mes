# Hospital Pharmaceutical MES — Global UI Design System V2

Status: **APPROVED GLOBAL VISUAL BASELINE**  
Approved: 2026-10-05  
Applies to: all current and future Vue business pages.  
Business authority remains: **FINAL BASELINE COMPLETE v1.0.23** and approved DCPs, as governed by [PROJECT_BASELINE.md](../PROJECT_BASELINE.md). The approved Global UI Design System V2 visual rules remain unchanged.

## 1. Design intent

The approved QA Batch Release concept (first generated variant) is the global visual reference: restrained Apple-like clarity, professional pharmaceutical MES density, strong information hierarchy, white surfaces, blue navigation/action accents, explicit GMP status semantics, and minimal decoration.

This is a **visual/design-system baseline**, not a new business contract. It must never add, remove, rename, reinterpret, or bypass frozen fields, states, permissions, routes, APIs, signatures, audit evidence, gates, or workflows.

## 2. Global shell

- Desktop sidebar target: 224–232 px expanded; collapsible.
- Header target: 56 px.
- Content background: very light neutral blue/gray, not pure white.
- Content gutter: 24 px desktop; 16 px tablet; 12–16 px mobile.
- Breadcrumb is secondary navigation and must not visually compete with page title.
- Sidebar uses domain grouping rather than a flat list where permissions expose many modules.
- Approved [DCP-GLOBAL-NAVIGATION-001](../development/DCP-GLOBAL-NAVIGATION-001-APPROVED.md): all shell variants consume one shared navigation configuration. Domain order is 首页、基础管理、WMS管理、质量管理、生产管理、成品管理、系统管理; permissions hide inaccessible entries and empty domains without reordering the remaining domains. Long sidebars scroll; production shell variants do not maintain separate destination definitions.
- Final approved 基础管理 submenu: 物料主数据、供应商、组织、单位、单位换算、设备、人员资格、产品管理、生产工艺. WMS管理 submenu: 原辅料收货记录、库存管理、领料申请、出库管理、退料管理. Both use existing view permissions and retain this order after filtering.
- Header and sidebar remain visually quiet; the current task/page is the focal point.
- Avoid large uninterrupted dark blocks unless required by an approved shell variant.

- Approved quality submenu: 请验单、取样记录、样品、检验记录、检验报告、QC质量标准、生产质量计划、生产检验、质量调查. Existing routes/view permissions and quality logic are unchanged. WMS routes stay /wms/receipts, /wms/inventory, /wms/requests, /wms/issues, /wms/returns; backend MaterialIssue remains, UI uses 出库.

## 3. Typography

Preferred UI stack: Inter / system UI / Segoe UI / Microsoft YaHei / PingFang SC / sans-serif.

- Page title: 20–22 px, weight 600–700.
- Object/business identifier: 17–20 px, weight 600–700.
- Section title: 15–16 px, weight 600.
- Body/control text: 13–14 px.
- Secondary/meta text: 12–13 px.
- Helper text: 12 px minimum.
- Avoid tiny low-contrast text for regulated evidence.
- IDs, hashes and digests may use a legible monospace stack where useful.

## 4. Spacing and rhythm

Use a small consistent spacing scale: 4 / 8 / 12 / 16 / 20 / 24 / 32.

- Page sections: 16–24 px vertical gap.
- Card internal padding: typically 16–20 px.
- Form row vertical rhythm: 12–16 px.
- Dense evidence tables may use 10–12 px cell padding.
- Do not create large empty areas merely to fill the viewport.

## 5. Surfaces

Approved menu prototype reference2026-10-10: query/list headings share full-width1px neutral divider; [bounded menu supplement](../development/DCP-MENU-CONFIGURATION-001-APPROVED.md). No UI V3 or global shell redesign.

- Cards: white or near-white.
- Radius: 8–10 px.
- Prefer subtle 1 px neutral borders and background separation over heavy shadows.
- Shadow, when used, must be soft and low contrast.
- Do not nest multiple visually heavy cards.
- Important blockers may use a very light semantic tint, never a saturated full-card fill.

## 6. Controls

- Standard control height: 32–36 px.
- Input/select/control boundaries use a neutral control-border token that maintains at least 3:1 non-text contrast against the control surface; card/table separators remain on the lighter structural border token.
- Labels and controls stay horizontal on desktop and mobile unless the approved template explicitly requires another layout.
- Standard edit label width: approximately 110–130 px depending on viewport/template.
- Required fields use a restrained red marker.
- One primary action per local decision area.
- On create/edit pages, a child-table or child-record add action is the local primary action: place it at the right side of that section's title bar, use the blue primary treatment, and do not duplicate it below the child content. Read-only and unauthorized states do not expose it.
- Secondary actions use default/ghost treatment.
- Destructive/reject actions must be visually distinct but not compete with the primary safe action.
- Disabled regulated actions must explain the unmet prerequisite nearby.

## 7. Status semantics

Approved bounded primary-blue accessibility supplement (2026-11-02): [exact approval and scope](../development/decisions/PROCESS_G5_A11Y_SUPPLEMENT_20261102_APPROVED.md). Primary normal `#1668dc`, hover `#0958d9`, active `#003eb3`; CSS and Ant theme/portals share these exact values. Normal-sized text and white-on-primary labels must meet 4.5:1 against their actual backgrounds. This changes only primary blue values; T1–T6, typography, spacing, heights, semantic meanings and all business/GxP contracts remain unchanged. Original historical release evidence retains its original colors.

Canonical visual semantics:

- Blue: primary action / active navigation / informational state.
- Green: PASS / complete / available / successful.
- Amber/orange: pending / warning / incomplete prerequisite.
- Red: blocked / rejected / failed / destructive.
- Gray: disabled / historical / inactive / neutral.

Use text + icon/tag; never rely on color alone.

## 8. Tables

- Standard row height target: ~44 px.
- Header uses subtle neutral background.
- Primary business identifier is visually stronger than metadata.
- Actions remain compact and right aligned where practical.
- Empty state must explain what is missing or the next valid action when relevant.
- Preserve query filters and pagination across normal detail navigation where the page contract requires it.

## 9. Forms

- Query forms are compact and scan-friendly.
- Create/Edit forms use logical sections; do not render a single undifferentiated wall of fields.
- Desktop form pages normally use two columns when field semantics permit.
- Mobile becomes one column but retains readable label/control pairing.
- Long reason/comment fields may span full width.
- Business references use pickers/search selectors, not raw database ID entry.

## 10. Regulated/GMP UX

- Gate state, signature state, review state and evidence completeness must be visible before the user attempts a controlled action.
- Do not hide why a controlled action is disabled.
- Corrections, invalidations, reversals and historical revisions must remain visually distinguishable from current values.
- Audit/evidence views favor readability and traceability over decorative density.
- QA decision pages must answer immediately: which object, current state, can it proceed, what blocks it, and what action is available.

## 11. Responsive behavior

Current validation scope, user-approved2026-12-04: [desktop-only MES](../development/decisions/MES_DESKTOP_ONLY_SCOPE_20261204_APPROVED.md). Desktop1440/1280 are the current default; mobile/tablet-specific wording below is retained historical design guidance and does not require mobile implementation or testing. Desktop readability, controlled scrolling and keyboard operation remain required.

- Desktop is the primary operational target.
- Tablet/mobile must remain usable for review and lightweight operations.
- At <=900 px, multi-column forms/work areas may collapse to one column.
- Do not allow label/control pairs to degrade into inconsistent page-by-page layouts.
- Wide evidence tables use controlled horizontal scrolling rather than shrinking text below readable size.

## 12. Prohibited visual drift

Codex/agents must not:
- invent page-specific fonts, colors, spacing systems, radii or shadows;
- introduce a new global visual language for one module;
- use decorative gradients/glassmorphism/neon effects;
- convert independent Query/Create/View/Edit routes into ad-hoc modal CRUD;
- create a seventh business page structure without approved design change;
- copy the QA Decision Workbench layout onto unrelated CRUD pages;
- treat generated reference imagery as authority over frozen business contracts.

## 13. Reference implementation principle

The approved first QA Batch Release concept is the visual reference for hierarchy, density, status treatment, card restraint, evidence presentation and decision clarity. It is **T6 Decision Workbench**, not a universal page wireframe.

All pages inherit this Design System and select exactly one approved page template from `MES_PAGE_TEMPLATE_STANDARD_V2.md`.

User-approved ordinary-page mapping 2026-10-13: basic query/list surfaces are T1, ordinary create/edit surfaces are T2, and read-only views are T3. Special-purpose designers/workbenches keep their approved specialized composition while inheriting this global visual system. Button order (user-approved 2026-11-02): important action left, auxiliary action right, both right aligned — T1 uses `查询 → 重置`; ordinary T2 uses `保存/提交 → 取消/返回`. Supersedes the 2026-10-13 order; see [BUTTON_ORDER_IMPORTANT_FIRST_20261102](../development/decisions/BUTTON_ORDER_IMPORTANT_FIRST_20261102.md).


Approved entry/navigation delta: DCP-PRODUCTION-FINISHED-ENTRY-001, frozen v1.0.23. Seven shared domains, production five/finished nine entries; new selectors select T1 exactly, existing details/workbenches retain T3/T5/T6. No new visual system, T7, business state, permission code or QA/signature rule.


## 14. Global ordinary-page interaction — approved 2026-11-02

Authority: [MES_GLOBAL_UX_INTERACTION_20261102_APPROVED](../development/decisions/MES_GLOBAL_UX_INTERACTION_20261102_APPROVED.md). Mandatory in **G1/G2 design and prototype, G3/G3.5 handoff, G4 implementation, G5 acceptance**; still Global UI V2, no UI V3.

- T1 query actions: `查询 → 重置`, primary before auxiliary, right-aligned. Reset restores default filters/sort/first page and re-queries; responsive wrapping never reverses group order.
- Ordinary T2 create/edit header: **title only**; no subtitle, explanation, header back-to-list or repeated object summary. Keep cancel in the bottom action group with unsaved-edit protection; T3 view uses its own approved detail header.
- Ordinary T2 child-list add/edit: **centered modal** only; no table inline editor or below-table edit form. Add button stays on the right of the child section heading; modal footer `保存/确认 → 取消` must override Ant Design Vue defaults.
- All action groups: primary on left, auxiliary to right, destructive last with its existing permission/confirmation. Every query/form label and control remain on the same horizontal row; narrow viewports wrap whole pairs only.
- Opening, saving, canceling or refreshing a child modal and handling HTTP failures/409 MUST NOT clear unsaved main-form input. G1/G2/G5 include screenshot+DOM/button-order evidence, modal interaction, recovery and permissions. No change to business/GMP/API/state/audit contracts without bounded approval.

## Approved bounded control removal — 2026-10-09

Human-approved [DCP-BASIC-NO-AUDIT-VERSION-001](../development/DCP-BASIC-NO-AUDIT-VERSION-001-APPROVED.md) supersedes only basic maintenance audit/version controls and the process binding of new production/eBR work. [Bounded contract](../architecture/BASIC_CURRENT_DEFINITION_CONTRACT.md) specifies database, domain, state, API, permissions, UI, migration, integration and RTM changes. Basic pages retain UI V2 and their existing T1–T6 templates, without audit panels, client version controls or process revision actions. Production/eBR retain their own audit, signatures, revision checks and immutable frozen evidence. Historical releases and evidence remain immutable. Runtime verification/status is only MES_TASKS.md. This approved supplement does not authorize any further business/UI redesign.

Approved 2026-10-09 [eBR template-name supplement](../development/DCP-EBR-TEMPLATE-NAME-001-APPROVED.md): retain existing page structures and visual authority; create requires 模板名称, draft designer edits it through controlled Save, list/detail/production selectors show name with code/revision, and keyword searches name or code. Unnamed historical revisions display 未命名（历史模板）; signed/frozen history is not backfilled. No broader UI redesign is authorized.
